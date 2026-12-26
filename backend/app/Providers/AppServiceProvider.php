<?php

namespace App\Providers;

use App\Contracts\Interviewer;
use App\Models\User;
use App\Services\Ai\ClaudeInterviewer;
use App\Services\Ai\GeminiInterviewer;
use App\Services\Ai\OfflineInterviewer;
use App\Services\LessonLibrary;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(LessonLibrary::class);

        $this->app->bind(Interviewer::class, fn () => match (config('interview.driver')) {
            'claude' => new ClaudeInterviewer(
                (string) config('interview.claude.key'),
                config('interview.claude.model'),
                config('interview.claude.version'),
                config('interview.claude.timeout'),
                config('interview.claude.url'),
            ),
            'gemini' => new GeminiInterviewer(
                (string) config('interview.gemini.key'),
                config('interview.gemini.model'),
                config('interview.gemini.timeout'),
                config('interview.gemini.url'),
            ),
            default => new OfflineInterviewer,
        });
    }

    public function boot(): void
    {
        // Ngoài production, N+1 và gán sai cột sẽ báo lỗi ngay thay vì âm thầm bỏ qua.
        Model::shouldBeStrict(! $this->app->isProduction());

        Password::defaults(fn () => Password::min(8));

        Gate::define('admin', fn (User $user) => $user->is_admin);

        ResetPassword::toMailUsing(function (User $user, string $token) {
            // Token nằm sau dấu # nên trình duyệt không gửi nó lên máy chủ hay ghi vào log truy cập.
            $url = config('interview.frontend_url').'/dat-lai-mat-khau#'.http_build_query(['token' => $token, 'email' => $user->email]);

            return (new MailMessage)
                ->subject('Đặt lại mật khẩu DevMetro')
                ->greeting("Chào {$user->name},")
                ->line('Bạn vừa yêu cầu đặt lại mật khẩu. Link dưới đây dùng được trong 60 phút.')
                ->action('Đặt mật khẩu mới', $url)
                ->line('Nếu không phải bạn yêu cầu, cứ bỏ qua email này, mật khẩu vẫn giữ nguyên.')
                ->salutation('DevMetro');
        });

        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        // Chưa bật AI thì chấm bằng từ khoá, không tốn tiền nên không tính vào trần trong ngày.
        $ai = fn (Request $request) => ! $this->app->make(Interviewer::class)->isAi() ? Limit::perMinute(30)->by('offline:'.$request->user()->id) : [
            Limit::perMinute(15)->by('ai-minute:'.$request->user()->id),
            Limit::perDay(config('interview.daily_limit'))->by('ai-day:'.$request->user()->id),
        ];
        RateLimiter::for('ai', $ai);
        // Chỉ tạo buổi từ tin tuyển dụng mới tốn lượt AI.
        RateLimiter::for('ai-questions', fn (Request $request) => $request->input('source') === 'job_description' ? $ai($request) : Limit::perMinute(30)->by($request->user()->id));
    }
}
