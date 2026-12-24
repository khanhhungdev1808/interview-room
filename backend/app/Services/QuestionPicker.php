<?php

namespace App\Services;

use App\Enums\Level;
use App\Enums\Track;
use App\Models\Question;
use App\Models\User;
use Illuminate\Support\Collection;

/** Chọn câu hợp cấp độ, ưu tiên câu chưa gặp rồi đến câu từng làm yếu. */
class QuestionPicker
{
    public function __construct(private readonly AttemptHistory $history) {}

    /** @return Collection<int, Question> */
    public function pick(User $user, Track $track, Level $level, int $count): Collection
    {
        $seen = $this->history->latest($user);

        return Question::query()->where('track', $track)->where('is_active', true)->get()
            ->shuffle()
            ->sortBy(function (Question $question) use ($seen, $level) {
                $penalty = abs($question->difficulty - $level->value);
                $previous = $seen->get("bank:{$question->id}");

                // Câu đã gặp bị lùi lại 0,5 đến 1,5 bậc tuỳ điểm lần trước.
                return $previous ? $penalty + 0.5 + (int) $previous->answer?->score / 10 : $penalty;
            })
            ->take($count)
            ->sortBy('difficulty')
            ->values();
    }
}
