<?php

namespace App\Services;

use App\Contracts\Interviewer;
use App\Data\SessionOptions;
use App\Enums\AnswerStatus;
use App\Enums\FollowUpStatus;
use App\Enums\Language;
use App\Enums\SessionSource;
use App\Enums\SessionStatus;
use App\Enums\SummaryStatus;
use App\Enums\Track;
use App\Jobs\CommentFollowUp;
use App\Jobs\GenerateSessionQuestions;
use App\Jobs\GradeAnswer;
use App\Jobs\SummarizeSession;
use App\Models\Answer;
use App\Models\InterviewSession;
use App\Models\Question;
use App\Models\SessionQuestion;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** Toàn bộ luật nghiệp vụ của một buổi phỏng vấn; controller chỉ gọi vào đây. */
class InterviewService
{
    public function __construct(
        private readonly QuestionPicker $picker,
        private readonly AttemptHistory $history,
        private readonly ReviewScheduler $reviews,
        private readonly Interviewer $interviewer,
    ) {}

    public function startFromBank(User $user, Track $track, SessionOptions $options): InterviewSession
    {
        $questions = $this->picker->pick($user, $track, $options->level, $options->count)->map(fn (Question $q) => [
            'question_id' => $q->id,
            'topic' => $q->topic,
            'content' => $q->contentIn($options->language),
            'key_points' => $q->key_points,
            'lesson' => $q->lesson,
        ])->all();

        return $this->start($user, SessionSource::Bank, $options, $questions, $track);
    }

    public function startFromWeak(User $user, SessionOptions $options): InterviewSession
    {
        return $this->start($user, SessionSource::Weak, $options, $this->repeat($this->history->weak($user, $options->count), $options->language));
    }

    public function startFromReview(User $user, SessionOptions $options): InterviewSession
    {
        return $this->start($user, SessionSource::Review, $options, $this->repeat($this->reviews->dueQuestions($user, $options->count), $options->language));
    }

    public function startFromJobDescription(User $user, ?string $jobDescription, ?string $background, SessionOptions $options): InterviewSession
    {
        $session = $user->interviewSessions()->create([
            ...$this->attributes(SessionSource::JobDescription, $options),
            'question_count' => $options->count,
            'status' => SessionStatus::Preparing,
            'job_description' => $jobDescription,
            'candidate_background' => $background,
        ]);
        GenerateSessionQuestions::dispatch($session->id);

        return $session->refresh();
    }

    public function submit(SessionQuestion $question, string $content, int $duration): Answer
    {
        $answer = $this->replaceAnswer($question, [
            'content' => $content,
            'duration_seconds' => $duration,
            'status' => AnswerStatus::Grading,
        ]);
        GradeAnswer::dispatch($answer->id, $answer->attempt);

        return $answer;
    }

    public function skip(SessionQuestion $question, int $duration): Answer
    {
        return $this->replaceAnswer($question, [
            'content' => null,
            'duration_seconds' => $duration,
            'status' => AnswerStatus::Skipped,
            'score' => 0,
        ]);
    }

    public function submitFollowUp(SessionQuestion $question, string $content): Answer
    {
        $answer = DB::transaction(function () use ($question, $content) {
            $answer = $question->answer()->lockForUpdate()->first();
            if ($answer?->status !== AnswerStatus::Graded || blank($answer->follow_up_question)) {
                throw ValidationException::withMessages(['content' => 'Câu này chưa có câu hỏi thêm.']);
            }
            if (in_array($answer->follow_up_status, [FollowUpStatus::Grading, FollowUpStatus::Done], true)) {
                throw ValidationException::withMessages(['content' => 'Bạn đã trả lời câu hỏi thêm này.']);
            }
            $answer->update(['follow_up_answer' => $content, 'follow_up_status' => FollowUpStatus::Grading]);

            return $answer;
        });
        CommentFollowUp::dispatch($answer->id, $answer->attempt);

        return $answer;
    }

    public function complete(InterviewSession $session): InterviewSession
    {
        [$session, $needsSummary] = DB::transaction(function () use ($session) {
            $session = InterviewSession::query()->lockForUpdate()->findOrFail($session->id);
            if ($session->status === SessionStatus::Completed) {
                return [$session, false];
            }

            $this->ensureInProgress($session);
            $answers = $session->questions()->with('answer')->get()->pluck('answer');
            if ($answers->contains(fn (?Answer $a) => ! $a?->status->isFinal())) {
                throw ValidationException::withMessages(['session' => 'Còn câu chưa trả lời hoặc chưa chấm xong.']);
            }

            // Bỏ qua hết thì không có gì để nhận xét, khỏi tốn một lượt gọi AI.
            $needsSummary = $this->interviewer->isAi() && $answers->contains(fn (Answer $a) => $a->status === AnswerStatus::Graded);
            $session->update([
                'status' => SessionStatus::Completed,
                'average_score' => round((float) $answers->avg('score'), 1),
                'completed_at' => now(),
                'summary_status' => $needsSummary ? SummaryStatus::Pending : null,
            ]);
            $this->reviews->record($session);

            return [$session, $needsSummary];
        });

        if ($needsSummary) {
            SummarizeSession::dispatch($session->id);
            $session->refresh();
        }

        return $session;
    }

    public function retrySummary(InterviewSession $session): InterviewSession
    {
        if ($session->summary_status === null) {
            throw ValidationException::withMessages(['session' => 'Buổi này không có phần nhận xét.']);
        }
        // Đổi trạng thái ngay trong câu lệnh, để bấm hai lần liền cũng chỉ gọi AI một lần.
        $retrying = InterviewSession::query()->whereKey($session->id)->where('summary_status', SummaryStatus::Failed)
            ->update(['summary_status' => SummaryStatus::Pending]);
        if ($retrying) {
            SummarizeSession::dispatch($session->id);
        }

        return $session->refresh();
    }

    public function delete(InterviewSession $session): void
    {
        DB::transaction(function () use ($session) {
            $this->reviews->detach($session);
            $session->delete();
        });
    }

    /** Tạo link xem kết quả; gọi lại vẫn trả về link cũ. */
    public function share(InterviewSession $session): InterviewSession
    {
        if ($session->status !== SessionStatus::Completed) {
            throw ValidationException::withMessages(['session' => 'Chỉ chia sẻ được buổi đã hoàn thành.']);
        }
        if ($session->share_token === null) {
            $session->update(['share_token' => Str::random(40)]);
        }

        return $session;
    }

    /**
     * @param  Collection<int, SessionQuestion>  $questions
     * @return array<int, array<string, mixed>>
     */
    private function repeat(Collection $questions, Language $language): array
    {
        return $questions->map(fn (SessionQuestion $q) => [
            'question_id' => $q->question_id,
            'topic' => $q->topic,
            // Câu trong ngân hàng lấy lại đúng ngôn ngữ của buổi mới; câu do AI soạn thì giữ nguyên.
            'content' => $q->question ? $q->question->contentIn($language) : $q->content,
            'key_points' => $q->question ? $q->question->key_points : $q->key_points,
            'lesson' => $q->question ? $q->question->lesson : $q->lesson,
        ])->all();
    }

    /** @return array<string, mixed> */
    private function attributes(SessionSource $source, SessionOptions $options): array
    {
        return [
            'source' => $source,
            'level' => $options->level,
            'language' => $options->language,
            'seconds_per_question' => $options->secondsPerQuestion,
        ];
    }

    /** @param  array<int, array<string, mixed>>  $questions */
    private function start(User $user, SessionSource $source, SessionOptions $options, array $questions, ?Track $track = null): InterviewSession
    {
        if ($questions === []) {
            throw ValidationException::withMessages(['source' => 'Không có câu hỏi nào phù hợp.']);
        }

        return DB::transaction(function () use ($user, $source, $options, $questions, $track) {
            $session = $user->interviewSessions()->create([
                ...$this->attributes($source, $options),
                'track' => $track,
                'question_count' => count($questions),
                'status' => SessionStatus::InProgress,
            ]);
            $session->questions()->createMany(array_map(
                fn (array $q, int $i) => [...$q, 'position' => $i + 1], $questions, array_keys(array_values($questions)),
            ));

            return $session->refresh();
        });
    }

    /** @param  array<string, mixed>  $values */
    private function replaceAnswer(SessionQuestion $question, array $values): Answer
    {
        return DB::transaction(function () use ($question, $values) {
            // Khoá buổi để không nộp bài chen vào lúc buổi đang được chốt điểm.
            $this->ensureInProgress(InterviewSession::query()->lockForUpdate()->findOrFail($question->interview_session_id));

            $previous = $question->answer()->first();
            if ($previous?->status === AnswerStatus::Grading) {
                throw ValidationException::withMessages(['content' => 'Câu này đang được chấm.']);
            }

            if ($previous?->status === AnswerStatus::Graded) {
                $previous->revisions()->create([
                    'attempt' => $previous->attempt,
                    'content' => (string) $previous->content,
                    'score' => (int) $previous->score,
                ]);
            }

            return $question->answer()->updateOrCreate([], [
                'score' => null,
                'feedback' => null,
                'graded_by' => null,
                'graded_at' => null,
                'follow_up_question' => null,
                'follow_up_answer' => null,
                'follow_up_comment' => null,
                'follow_up_status' => null,
                ...$values,
                'attempt' => ($previous->attempt ?? 0) + 1,
            ]);
        });
    }

    private function ensureInProgress(InterviewSession $session): void
    {
        if ($session->status !== SessionStatus::InProgress) {
            throw ValidationException::withMessages(['session' => 'Buổi phỏng vấn này không còn nhận câu trả lời.']);
        }
    }
}
