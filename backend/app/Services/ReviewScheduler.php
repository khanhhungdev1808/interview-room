<?php

namespace App\Services;

use App\Models\InterviewSession;
use App\Models\ReviewCard;
use App\Models\SessionQuestion;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Lặp lại ngắt quãng theo hộp Leitner: trả lời tốt thì câu lên hộp cao hơn
 * và lâu mới hỏi lại, trả lời yếu thì rơi về hộp đầu.
 */
class ReviewScheduler
{
    /** Số ngày chờ của từng hộp. */
    public const INTERVALS = [1, 3, 7, 16, 35];

    private const GOOD = 8;

    private const PASS = 6;

    public function __construct(
        private readonly LocalCalendar $calendar,
        private readonly AttemptHistory $history,
    ) {}

    /** Gọi khi buổi vừa kết thúc, trong cùng transaction chốt điểm. */
    public function record(InterviewSession $session): void
    {
        $questions = $session->questions()->with('answer')->get();
        $cards = ReviewCard::query()->where('user_id', $session->user_id)
            ->whereIn('question_key', $questions->map->key())
            ->get()->keyBy('question_key');

        foreach ($questions as $question) {
            $box = $this->nextBox($cards->get($question->key())?->box, (int) $question->answer?->score);

            $session->user->reviewCards()->updateOrCreate(['question_key' => $question->key()], [
                'session_question_id' => $question->id,
                'box' => $box,
                'due_on' => $this->calendar->today()->addDays(self::INTERVALS[$box])->toDateString(),
            ]);
        }
    }

    /**
     * Gọi trước khi xoá một buổi. Thẻ ôn trỏ vào câu của buổi đó và sẽ bị xoá theo,
     * nên chuyển sang lần gần nhất gặp câu ấy ở buổi khác. Không còn buổi nào khác thì để nó mất.
     */
    public function detach(InterviewSession $session): void
    {
        $leaving = $session->questions()->get(['id', 'question_id', 'content']);
        $cards = ReviewCard::query()->where('user_id', $session->user_id)->whereIn('session_question_id', $leaving->modelKeys())->get();
        if ($cards->isEmpty()) {
            return;
        }

        $others = $this->history->finished($session->user)
            ->where('interview_session_id', '!=', $session->id)
            ->where(fn ($q) => $q->whereIn('question_id', $leaving->pluck('question_id')->filter())
                ->orWhere(fn ($q) => $q->whereNull('question_id')->whereIn('content', $leaving->whereNull('question_id')->pluck('content'))))
            ->orderBy('id')->get(['id', 'question_id', 'content'])
            ->keyBy(fn (SessionQuestion $q) => $q->key());

        foreach ($cards as $card) {
            if ($other = $others->get($card->question_key)) {
                $card->update(['session_question_id' => $other->id]);
            }
        }
    }

    /** @return Builder<ReviewCard> */
    public function due(User $user): Builder
    {
        return ReviewCard::query()->whereBelongsTo($user)->whereDate('due_on', '<=', $this->calendar->today()->toDateString());
    }

    /** @return Collection<int, SessionQuestion> */
    public function dueQuestions(User $user, int $count): Collection
    {
        return $this->due($user)->with('sessionQuestion.question')
            ->orderBy('box')->orderBy('due_on')->limit($count)
            ->get()->map(fn (ReviewCard $card) => $card->sessionQuestion);
    }

    public function nextBox(?int $current, int $score): int
    {
        return match (true) {
            $score < self::PASS => 0,
            $score < self::GOOD => $current ?? 1,
            $current === null => 2,
            default => min($current + 1, count(self::INTERVALS) - 1),
        };
    }
}
