<?php

namespace App\Services;

use App\Enums\AnswerStatus;
use App\Enums\FollowUpStatus;
use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\SessionStatus;
use App\Enums\Track;
use App\Jobs\CommentFollowUp;
use App\Jobs\GenerateSessionQuestions;
use App\Jobs\GradeAnswer;
use App\Models\Answer;
use App\Models\InterviewSession;
use App\Models\SessionQuestion;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Toàn bộ luật nghiệp vụ của một buổi phỏng vấn; controller chỉ gọi vào đây. */
class InterviewService
{
    public function __construct(
        private readonly QuestionPicker $picker,
        private readonly AttemptHistory $history,
    ) {}

    public function startFromBank(User $user, Track $track, Level $level, int $count): InterviewSession
    {
        $questions = $this->picker->pick($user, $track, $level, $count)
            ->map(fn ($q) => ['question_id' => $q->id, ...$q->only('topic', 'content', 'key_points')]);

        return $this->start($user, SessionSource::Bank, $level, $questions->all(), $track);
    }

    public function startFromWeak(User $user, Level $level, int $count): InterviewSession
    {
        $questions = $this->history->weak($user)->take($count)
            ->map(fn ($q) => $q->only('question_id', 'topic', 'content', 'key_points'));

        return $this->start($user, SessionSource::Weak, $level, $questions->all());
    }

    public function startFromJobDescription(User $user, string $jobDescription, Level $level, int $count): InterviewSession
    {
        $session = $user->interviewSessions()->create([
            'source' => SessionSource::JobDescription,
            'level' => $level,
            'question_count' => $count,
            'status' => SessionStatus::Preparing,
            'job_description' => $jobDescription,
        ]);
        GenerateSessionQuestions::dispatch($session->id);

        return $session;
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
        return DB::transaction(function () use ($session) {
            $session = InterviewSession::query()->lockForUpdate()->findOrFail($session->id);
            if ($session->status === SessionStatus::Completed) {
                return $session;
            }

            $this->ensureInProgress($session);
            $answers = $session->questions()->with('answer')->get()->pluck('answer');
            if ($answers->contains(fn (?Answer $a) => ! $a?->status->isFinal())) {
                throw ValidationException::withMessages(['session' => 'Còn câu chưa trả lời hoặc chưa chấm xong.']);
            }

            $session->update([
                'status' => SessionStatus::Completed,
                'average_score' => round($answers->avg('score'), 1),
                'completed_at' => now(),
            ]);

            return $session;
        });
    }

    /** @param  array<int, array<string, mixed>>  $questions */
    private function start(User $user, SessionSource $source, Level $level, array $questions, ?Track $track = null): InterviewSession
    {
        if ($questions === []) {
            throw ValidationException::withMessages(['source' => 'Không có câu hỏi nào phù hợp.']);
        }

        return DB::transaction(function () use ($user, $source, $level, $questions, $track) {
            $session = $user->interviewSessions()->create([
                'source' => $source,
                'track' => $track,
                'level' => $level,
                'question_count' => count($questions),
                'status' => SessionStatus::InProgress,
            ]);
            $session->questions()->createMany(
                collect($questions)->values()->map(fn ($q, $i) => [...$q, 'position' => $i + 1]),
            );

            return $session;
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
                'attempt' => ($previous?->attempt ?? 0) + 1,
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
