<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/** Việc gọi AI ở nền: AI hay quá tải nhất thời nên thử lại vài lần, giãn dần. */
abstract class AiJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var int|list<int> */
    public int|array $backoff = [5, 20];

    // Phải nhỏ hơn retry_after của queue (90 giây), nếu không job có thể chạy trùng.
    public int $timeout = 75;
}
