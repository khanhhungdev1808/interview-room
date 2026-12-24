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

    public function __construct(private readonly LocalCalendar $calendar) {}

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
