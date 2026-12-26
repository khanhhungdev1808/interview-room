<?php

namespace Tests\Feature;

use App\Models\Question;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_can_be_reset_by_email_once(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

        $token = '';
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n) use ($user, &$token) {
            $token = $n->token;
            $this->assertStringContainsString('/dat-lai-mat-khau#token=', $n->toMail($user)->actionUrl);

            return true;
        });

        $form = ['token' => $token, 'email' => $user->email, 'password' => 'mat-khau-moi', 'password_confirmation' => 'mat-khau-moi'];
        $this->postJson('/api/reset-password', $form)->assertNoContent();
        $this->assertTrue(Hash::check('mat-khau-moi', $user->fresh()->password));
        $this->postJson('/api/reset-password', $form)->assertUnprocessable();
    }

    public function test_forgot_password_does_not_reveal_whether_an_email_exists(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $known = $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk()->json();
        $unknown = $this->postJson('/api/forgot-password', ['email' => 'la@example.com'])->assertOk()->json();

        $this->assertSame($known, $unknown);
        Notification::assertCount(1);
    }

    public function test_profile_and_password_can_be_changed(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->patchJson('/api/me', ['name' => 'Tên mới', 'is_admin' => true])->assertJsonPath('data.name', 'Tên mới')->assertJsonPath('data.is_admin', false);
        $new = ['password' => 'mat-khau-moi', 'password_confirmation' => 'mat-khau-moi'];
        $this->putJson('/api/me/password', ['current_password' => 'sai', ...$new])->assertJsonValidationErrorFor('current_password');
        $this->putJson('/api/me/password', ['current_password' => 'password', ...$new])->assertNoContent();
        // Thiết bị đang dùng không bị đăng xuất sau khi đổi mật khẩu.
        $this->getJson('/api/me')->assertOk();
    }

    public function test_changing_the_password_logs_out_a_remembered_device(): void
    {
        $user = User::factory()->create();
        $remember = collect($this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->headers->getCookies())
            ->firstOrFail(fn ($cookie) => str_starts_with($cookie->getName(), 'remember_web'));
        // Mở lại trình duyệt: phiên đã hết, chỉ còn cookie ghi nhớ đăng nhập.
        $reopen = function () use ($remember) {
            $this->app['auth']->forgetGuards();
            $this->flushSession();

            return $this->withCredentials()->withUnencryptedCookie($remember->getName(), (string) $remember->getValue())->getJson('/api/me');
        };
        $reopen()->assertOk();

        $this->putJson('/api/me/password', ['current_password' => 'password', 'password' => 'mat-khau-moi', 'password_confirmation' => 'mat-khau-moi'])->assertNoContent();

        $reopen()->assertUnauthorized();
    }

    public function test_deleting_an_account_removes_its_data(): void
    {
        Question::factory()->count(3)->create();
        $user = User::factory()->create();
        $this->actingAs($user);
        $this->postJson('/api/sessions', ['source' => 'bank', 'track' => 'vue', 'level' => 1, 'question_count' => 3])->assertCreated();

        $this->deleteJson('/api/me', ['current_password' => 'sai'])->assertUnprocessable();
        $this->deleteJson('/api/me', ['current_password' => 'password'])->assertNoContent();

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('session_questions', 0);
    }

    public function test_only_admins_manage_questions(): void
    {
        $this->actingAs(User::factory()->create())->getJson('/api/admin/questions')->assertForbidden();
        $this->actingAs(User::factory()->create(['is_admin' => true]));

        $data = ['track' => 'vue', 'difficulty' => 1, 'topic' => 'Slot', 'content' => 'Slot là gì?', 'content_en' => null, 'key_points' => ['Ý một', 'Ý hai'], 'is_active' => true];
        $id = $this->postJson('/api/admin/questions', $data)->assertCreated()->json('data.id');
        $this->postJson('/api/admin/questions', [...$data, 'key_points' => ['một']])->assertJsonValidationErrorFor('key_points');
        $this->getJson('/api/admin/questions?search=slot')->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/questions?search=%25')->assertJsonCount(0, 'data');

        // Câu bị ẩn không còn được hỏi.
        $this->putJson("/api/admin/questions/{$id}", [...$data, 'is_active' => false])->assertJsonPath('data.is_active', false);
        $this->postJson('/api/sessions', ['source' => 'bank', 'track' => 'vue', 'level' => 1, 'question_count' => 3])->assertUnprocessable();
    }

    public function test_make_admin_command(): void
    {
        $user = User::factory()->create();
        $this->artisan('app:make-admin', ['email' => $user->email])->assertSuccessful();
        $this->assertTrue($user->fresh()->is_admin);
        $this->artisan('app:make-admin', ['email' => 'la@example.com'])->assertFailed();
    }
}
