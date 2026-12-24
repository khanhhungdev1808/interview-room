<?php

namespace Tests\Feature;

use App\Enums\Track;
use App\Models\User;
use App\Services\LessonLibrary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonTest extends TestCase
{
    use RefreshDatabase;

    /** @return list<int> */
    private function answers(string $slug): array
    {
        return array_column(app(LessonLibrary::class)->find($slug)['quiz'], 'answer');
    }

    /** Bắt lỗi soạn nội dung: thiếu mục, đáp án trỏ sai, bài liên quan không tồn tại. */
    public function test_every_lesson_is_complete(): void
    {
        $library = app(LessonLibrary::class);
        $lessons = array_merge(...array_column($library->groups(), 'lessons'));
        $slugs = array_column($lessons, 'slug');
        $this->assertSame($slugs, array_unique($slugs));

        foreach ($lessons as $lesson) {
            foreach (['title', 'short', 'what', 'does', 'role', 'caution', 'exercise'] as $field) {
                $this->assertNotEmpty($lesson[$field], "{$lesson['slug']}: {$field}");
            }
            $this->assertContains($lesson['priority'], [1, 2, 3], $lesson['slug']);
            $this->assertNotNull(Track::tryFrom($lesson['track']), $lesson['slug']);
            $this->assertGreaterThanOrEqual(3, count($lesson['terms']), $lesson['slug']);
            $this->assertGreaterThanOrEqual(2, count($lesson['quiz']), $lesson['slug']);
            foreach ($lesson['quiz'] as $question) {
                $this->assertArrayHasKey($question['answer'], $question['options'], $lesson['slug']);
                $this->assertSame($question['options'], array_unique($question['options']), $lesson['slug']);
            }
            foreach ($lesson['related'] as $related) {
                $this->assertContains($related, $slugs, $lesson['slug']);
            }
        }
    }

    public function test_guests_can_read_and_take_the_quiz_without_saving(): void
    {
        $this->getJson('/api/lessons')->assertOk()->assertJsonPath('data.0.lessons.0.completed', false);
        $this->getJson('/api/lessons/kafka')->assertOk()
            ->assertJsonPath('data.title', 'Kafka')
            ->assertJsonMissingPath('data.quiz.0.answer')->assertJsonMissingPath('data.quiz.0.explanation');
        $this->postJson('/api/lessons/kafka/quiz', ['answers' => $this->answers('kafka')])->assertOk()->assertJsonPath('data.passed', true);

        $this->assertDatabaseCount('lesson_progress', 0);
        $this->getJson('/api/lessons/khong-co')->assertNotFound();
    }

    public function test_a_lesson_is_done_only_when_every_answer_is_right(): void
    {
        $this->actingAs(User::factory()->create());
        $right = $this->answers('redis');
        $wrong = [($right[0] + 1) % 3, ...array_slice($right, 1)];

        $this->postJson('/api/lessons/redis/quiz', ['answers' => $wrong])->assertOk()
            ->assertJsonPath('data.passed', false)->assertJsonPath('data.results.0.correct', false)->assertJsonPath('data.results.0.answer', $right[0]);
        $this->getJson('/api/lessons/redis')->assertJsonPath('data.completed', false);

        $this->postJson('/api/lessons/redis/quiz', ['answers' => $right])->assertJsonPath('data.passed', true);
        $this->postJson('/api/lessons/redis/quiz', ['answers' => $wrong]);
        $this->getJson('/api/lessons/redis')->assertJsonPath('data.completed', true);
        $this->assertDatabaseCount('lesson_progress', 1);
    }

    public function test_progress_is_private_and_answers_are_validated(): void
    {
        $this->actingAs(User::factory()->create());
        $this->postJson('/api/lessons/git/quiz', ['answers' => $this->answers('git')])->assertOk();
        $this->postJson('/api/lessons/git/quiz', ['answers' => [0]])->assertUnprocessable();
        $this->postJson('/api/lessons/git/quiz', ['answers' => ['a', 'b']])->assertUnprocessable();

        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create());
        $this->getJson('/api/lessons/git')->assertJsonPath('data.completed', false);
    }
}
