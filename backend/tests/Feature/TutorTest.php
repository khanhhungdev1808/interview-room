<?php

namespace Tests\Feature;

use App\Enums\ExplanationStatus;
use App\Jobs\ExplainToLearner;
use App\Models\Explanation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class TutorTest extends TestCase
{
    use RefreshDatabase;

    public function test_asking_about_a_lesson_and_asking_again_keeps_the_context(): void
    {
        $this->actingAs(User::factory()->create());
        $first = $this->postJson('/api/explanations', ['lesson' => 'kafka', 'passage' => 'Offset', 'question' => 'Nghĩa là gì?'])
            ->assertAccepted()->assertJsonPath('data.status', 'done')->assertJsonPath('data.answer.short', 'Ngắn gọn.')->json('data');
        $this->getJson("/api/explanations/{$first['id']}")->assertJsonPath('data.question', 'Nghĩa là gì?');

        $this->postJson('/api/explanations', ['lesson' => 'kafka', 'question' => 'Cho ví dụ khác'])->assertAccepted();
        $this->assertSame('Kafka', $this->interviewer->asked->lesson['title']);
        $this->assertSame([['question' => 'Nghĩa là gì?', 'answer' => 'Ngắn gọn.']], $this->interviewer->asked->history);

        $this->postJson('/api/explanations', ['question' => 'Câu ngoài bài'])->assertAccepted();
        $this->assertSame([], $this->interviewer->asked->history);
        $this->getJson('/api/explanations?lesson=kafka')->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $first['id']);
    }

    public function test_questions_are_private_and_validated(): void
    {
        $this->actingAs(User::factory()->create());
        $id = $this->postJson('/api/explanations', ['question' => 'a'])->json('data.id');
        $this->postJson('/api/explanations', ['question' => ''])->assertUnprocessable();
        $this->postJson('/api/explanations', ['question' => 'a', 'lesson' => 'khong-co'])->assertUnprocessable();
        $this->postJson('/api/explanations', ['question' => 'a', 'passage' => str_repeat('a', 2001)])->assertUnprocessable();

        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create());
        $this->getJson("/api/explanations/{$id}")->assertNotFound();
        $this->getJson('/api/explanations')->assertJsonCount(0, 'data');
    }

    public function test_guests_are_asked_to_log_in(): void
    {
        $this->postJson('/api/explanations', ['question' => 'a'])->assertUnauthorized();
    }

    public function test_without_ai_it_is_refused_and_failures_are_reported(): void
    {
        $this->actingAs(User::factory()->create());
        $this->interviewer->ai = false;
        $this->postJson('/api/explanations', ['question' => 'a'])->assertUnprocessable();

        $this->interviewer->ai = true;
        Queue::fake();
        $id = $this->postJson('/api/explanations', ['question' => 'a'])->assertJsonPath('data.status', 'pending')->json('data.id');
        (new ExplainToLearner($id))->failed(null);
        $this->assertSame(ExplanationStatus::Failed, Explanation::findOrFail($id)->status);
    }
}
