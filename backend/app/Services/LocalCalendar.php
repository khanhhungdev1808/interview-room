<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use DateTimeInterface;

/**
 * Database lưu giờ UTC, nhưng "hôm nay" phải tính theo giờ người dùng:
 * luyện lúc 6 giờ sáng ở Việt Nam vẫn còn là hôm qua theo UTC.
 */
class LocalCalendar
{
    public function today(): CarbonImmutable
    {
        return CarbonImmutable::now($this->timezone())->startOfDay();
    }

    public function dateOf(DateTimeInterface $moment): string
    {
        return CarbonImmutable::instance($moment)->setTimezone($this->timezone())->toDateString();
    }

    private function timezone(): string
    {
        return config('interview.timezone');
    }
}
