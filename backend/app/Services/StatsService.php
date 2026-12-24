<?php

namespace App\Services;

use App\Enums\SessionStatus;
use App\Models\User;

class StatsService
{
    public function __construct(
        private readonly AttemptHistory $history,
        private readonly ReviewScheduler $reviews,
        private readonly ActivityService $activity,
    ) {}

    /** @return array<string, mixed> */
    public function for(User $user): array
    {
        $recent = $user->interviewSessions()
            ->where('status', SessionStatus::Completed)
            ->latest('completed_at')->latest('id')
            ->limit(10)->get(['id', 'average_score', 'completed_at']);

        $topics = $this->history->finished($user)
            ->join('answers', 'answers.session_question_id', '=', 'session_questions.id')
            ->groupBy('topic')
            ->selectRaw('topic, AVG(answers.score) as average, COUNT(*) as total')
            ->orderBy('average')
            ->toBase()->get();

        return [
            'sessions_count' => $user->interviewSessions()->where('status', SessionStatus::Completed)->count(),
            'recent_average' => $recent->isEmpty() ? null : round($recent->take(5)->avg('average_score'), 1),
            'recent' => $recent->reverse()->values()->map(fn ($s) => [
                'id' => $s->id,
                'score' => $s->average_score,
                'completed_at' => $s->completed_at,
            ]),
            'topics' => $topics->map(fn ($t) => [
                'topic' => $t->topic,
                'average' => round((float) $t->average, 1),
                'total' => (int) $t->total,
            ]),
            'activity' => $this->activity->for($user),
            'due_count' => $this->reviews->due($user)->count(),
            'weak_count' => $this->history->weak($user)->count(),
        ];
    }
}
