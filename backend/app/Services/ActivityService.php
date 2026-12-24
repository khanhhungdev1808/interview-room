<?php

namespace App\Services;

use App\Enums\SessionStatus;
use App\Models\InterviewSession;
use App\Models\User;
use Illuminate\Support\Collection;

/** Lịch luyện tập và chuỗi ngày liên tiếp. */
class ActivityService
{
    private const WEEKS = 16;

    public function __construct(private readonly LocalCalendar $calendar) {}

    /** @return array{streak: int, practiced_today: bool, days: list<array{date: string, count: int}>} */
    public function for(User $user): array
    {
        $counts = $user->interviewSessions()->where('status', SessionStatus::Completed)
            ->whereNotNull('completed_at')->get(['id', 'completed_at'])
            ->countBy(fn (InterviewSession $s) => $this->calendar->dateOf($s->completed_at));

        $today = $this->calendar->today();
        // Bắt đầu từ thứ hai để mỗi cột trên lịch là trọn một tuần.
        $first = $today->startOfWeek()->subWeeks(self::WEEKS - 1);
        $days = [];
        for ($day = $first; $day <= $today; $day = $day->addDay()) {
            $days[] = ['date' => $day->toDateString(), 'count' => (int) $counts->get($day->toDateString(), 0)];
        }

        return [
            'streak' => $this->streak($counts),
            'practiced_today' => $counts->has($today->toDateString()),
            'days' => $days,
        ];
    }

    /** @param  Collection<string, int>  $counts */
    private function streak(Collection $counts): int
    {
        $day = $this->calendar->today();
        // Hôm nay chưa luyện thì chuỗi vẫn còn, tính từ hôm qua.
        if (! $counts->has($day->toDateString())) {
            $day = $day->subDay();
        }
        for ($streak = 0; $counts->has($day->toDateString()); $day = $day->subDay()) {
            $streak++;
        }

        return $streak;
    }
}
