<?php

namespace App\Providers;

use App\Contracts\Interviewer;
use App\Services\Ai\ClaudeInterviewer;
use App\Services\Ai\OfflineInterviewer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(Interviewer::class, fn () => match (config('interview.driver')) {
            'claude' => new ClaudeInterviewer(
                (string) config('interview.claude.key'),
                config('interview.claude.model'),
                config('interview.claude.version'),
                config('interview.claude.timeout'),
                config('interview.claude.url'),
            ),
            default => new OfflineInterviewer,
        });
    }

    public function boot(): void
    {
        // Ngoài production, N+1 và gán sai cột sẽ báo lỗi ngay thay vì âm thầm bỏ qua.
        Model::shouldBeStrict(! $this->app->isProduction());

        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        $ai = fn (Request $request) => [
            Limit::perMinute(15)->by('ai-minute:'.$request->user()->id),
            Limit::perDay(config('interview.daily_limit'))->by('ai-day:'.$request->user()->id),
        ];
        RateLimiter::for('ai', $ai);
        // Chỉ tạo buổi từ tin tuyển dụng mới tốn lượt AI.
        RateLimiter::for('ai-questions', fn (Request $request) => $request->input('source') === 'job_description' ? $ai($request) : Limit::perMinute(30)->by($request->user()->id));
    }
}
