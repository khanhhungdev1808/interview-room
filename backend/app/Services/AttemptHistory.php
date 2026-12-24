<?php

namespace App\Services;

use App\Enums\AnswerStatus;
use App\Enums\SessionStatus;
use App\Models\SessionQuestion;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/** Những câu người dùng đã trả lời trong các buổi đã kết thúc. */
class AttemptHistory
{
    public const WEAK_BELOW = 6;

    /**
     * Lần trả lời gần nhất của từng câu hỏi, khoá theo SessionQuestion::key().
     *
     * @return Collection<string, SessionQuestion>
     */
    public function latest(User $user): Collection
    {
        // keyBy giữ phần tử sau cùng khi trùng khoá, nên xếp cũ trước mới sau.
        return $this->finished($user)->with(['answer', 'question'])->orderBy('id')->get()->keyBy(fn (SessionQuestion $q) => $q->key());
    }

    /** @return Collection<int, SessionQuestion> */
    public function weak(User $user): Collection
    {
        return $this->latest($user)
            ->filter(fn (SessionQuestion $q) => (int) $q->answer?->score < self::WEAK_BELOW)
            ->sortBy('answer.score')
            ->values();
    }

    /** @return Builder<SessionQuestion> */
    public function finished(User $user): Builder
    {
        return SessionQuestion::query()
            ->whereHas('session', fn ($q) => $q->whereBelongsTo($user)->where('status', SessionStatus::Completed))
            ->whereHas('answer', fn ($q) => $q->whereIn('status', [AnswerStatus::Graded, AnswerStatus::Skipped]));
    }
}
