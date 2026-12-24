<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_is_logged_in(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Hưng', 'email' => 'hung@example.com', 'password' => 'mat-khau-dai', 'password_confirmation' => 'mat-khau-dai',
        ])->assertCreated()->assertJsonPath('data.name', 'Hưng')->assertJsonMissingPath('data.password');

        $this->assertAuthenticated();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.email', 'hung@example.com');
    }

    public function test_register_rejects_a_taken_email_in_vietnamese(): void
    {
        User::factory()->create(['email' => 'hung@example.com']);

        $this->postJson('/api/register', [
            'name' => 'Hưng', 'email' => 'hung@example.com', 'password' => 'mat-khau-dai', 'password_confirmation' => 'mat-khau-dai',
        ])->assertUnprocessable()->assertJsonPath('errors.email.0', 'email này đã được dùng.');
    }

    public function test_login_rejects_a_wrong_password(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'sai'])->assertUnprocessable()->assertJsonValidationErrorFor('email');
        $this->assertGuest();
    }

    public function test_login_is_rate_limited(): void
    {
        foreach (range(1, 10) as $_) {
            $this->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'sai'])->assertUnprocessable();
        }
        $this->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'sai'])->assertTooManyRequests();
    }

    public function test_logout_ends_the_session(): void
    {
        $user = User::factory()->create();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk();
        $this->postJson('/api/logout')->assertNoContent();
        $this->assertGuest('web');
    }

    public function test_guests_cannot_reach_private_endpoints(): void
    {
        foreach (['/api/me', '/api/sessions', '/api/stats'] as $url) {
            $this->getJson($url)->assertUnauthorized();
            $this->get($url)->assertUnauthorized();
        }
    }
}
