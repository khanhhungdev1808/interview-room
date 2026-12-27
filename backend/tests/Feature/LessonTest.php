<?php

namespace Tests\Feature;

use App\Enums\Track;
use App\Models\Question;
use App\Models\User;
use App\Services\LessonLibrary;
use Database\Seeders\QuestionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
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
            foreach (['title', 'short', 'what', 'simple', 'does', 'role', 'caution', 'exercise'] as $field) {
                $this->assertNotEmpty($lesson[$field], "{$lesson['slug']}: {$field}");
            }
            $this->assertNotEmpty($lesson['say']['vi'] && $lesson['say']['en'], "{$lesson['slug']}: say");
            $this->assertContains($lesson['priority'], [1, 2, 3], $lesson['slug']);
            $this->assertNotNull(Track::tryFrom($lesson['track']), $lesson['slug']);
            $this->assertGreaterThanOrEqual(3, count($lesson['terms']), $lesson['slug']);
            foreach ($lesson['terms'] as $term) {
                $this->assertNotEmpty($term['meaning'] && $term['example'], "{$lesson['slug']}: {$term['term']}");
            }
            $this->assertCount(5, $lesson['quiz'], $lesson['slug']);
            // Bài không có hình chạy hay chỗ thực hành thì phải có phần đào sâu.
            $this->assertTrue(isset($lesson['parts']) || in_array($lesson['track'], ['dsa', 'git'], true), $lesson['slug']);
            foreach ($lesson['parts'] ?? [] as $part) {
                $this->assertNotEmpty($part['title'] && $part['text'] && ($part['code']['text'] ?? true), "{$lesson['slug']}: {$part['title']}");
            }
            foreach ($lesson['quiz'] as $question) {
                $this->assertArrayHasKey($question['answer'], $question['options'], $lesson['slug']);
                $this->assertSame($question['options'], array_unique($question['options']), $lesson['slug']);
                $this->assertNotEmpty($question['explanation'], $lesson['slug']);
            }
            foreach ([...$lesson['related'], ...$lesson['before']] as $other) {
                $this->assertContains($other, $slugs, $lesson['slug']);
                $this->assertNotSame($lesson['slug'], $other);
            }
            $this->assertGreaterThanOrEqual(3, count($lesson['steps']), $lesson['slug']);
            if ($lesson['code']) {
                $this->assertNotEmpty($lesson['code']['notes'], $lesson['slug']);
                $lines = explode("\n", $lesson['code']['text']);
                foreach ($lesson['code']['notes'] as $note) {
                    $this->assertNotEmpty(trim($lines[$note['line'] - 1] ?? ''), "{$lesson['slug']}: dòng {$note['line']}");
                }
            }
        }
    }

    public function test_the_glossary_covers_every_lesson_and_has_no_duplicates(): void
    {
        $data = $this->getJson('/api/glossary')->assertOk()->json('data');
        $this->assertEqualsCanonicalizing(array_column($data['lessons'], 'slug'), array_keys($data['names']));

        $slugs = array_column($data['lessons'], 'slug');
        foreach ($data['terms'] as $term) {
            $this->assertSame([], array_diff([...($term['in'] ?? []), ...(isset($term['more']) ? [$term['more']] : [])], $slugs), $term['term']);
        }

        // Từ có mục "in" được phép trùng, vì nghĩa của nó tuỳ bài đang đọc.
        $general = array_filter($data['terms'], fn (array $t) => ! isset($t['in']));
        $words = array_map(mb_strtolower(...), [...array_merge(...array_map(fn (array $t) => [$t['term'], ...$t['aliases']], array_values($general))), ...array_merge(...array_values($data['names']))]);
        $this->assertSame([], array_values(array_diff_assoc($words, array_unique($words))));
        foreach ($data['terms'] as $term) {
            $this->assertNotEmpty($term['what'] && $term['does'] && $term['role'], $term['term']);
        }
    }

    public function test_every_technical_question_points_to_a_lesson(): void
    {
        $library = app(LessonLibrary::class);
        $questions = File::json(database_path('data/questions.json'));
        foreach ($questions as $question) {
            $question['track'] === 'hr' ? $this->assertNull($question['lesson']) : $this->assertNotNull($library->find((string) $question['lesson']), $question['code']);
        }
    }

    public function test_every_question_in_the_file_reaches_the_database(): void
    {
        $questions = File::json(database_path('data/questions.json'));
        $this->assertSame([], array_keys(array_filter(array_count_values(array_column($questions, 'code')), fn (int $times) => $times > 1)));

        $this->seed(QuestionSeeder::class);
        $this->assertDatabaseCount('questions', count($questions));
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

    /** Bài nào cũng học sâu tiếp được, và đủ phần để không gặp mục trống. */
    public function test_every_lesson_goes_on_to_junior_and_middle(): void
    {
        $library = app(LessonLibrary::class);
        foreach (array_merge(...array_column($library->groups(), 'lessons')) as $lesson) {
            $levels = $library->levels($lesson['slug']);
            $this->assertSame(['junior', 'middle'], array_keys($levels), $lesson['slug']);
            foreach ($levels as $name => $deep) {
                $where = "{$lesson['slug']}, {$name}";
                $this->assertNotEmpty($deep['goal'], $where);
                $this->assertGreaterThanOrEqual(5, count($deep['parts']), $where);
                $this->assertGreaterThanOrEqual(2, count($deep['terms']), $where);
                $this->assertNotEmpty($deep['case']['title'] && $deep['case']['situation'], $where);
                $this->assertGreaterThanOrEqual(3, count($deep['case']['steps']), $where);
                $this->assertGreaterThanOrEqual(2, count($deep['questions']), $where);
                $this->assertGreaterThanOrEqual(5, count($deep['quiz']), $where);
                $this->assertNotEmpty($deep['task']['title'] && $deep['task']['text'], $where);
                $this->assertGreaterThanOrEqual(3, count($deep['task']['checks']), $where);
                foreach ($deep['quiz'] as $question) {
                    $this->assertArrayHasKey($question['answer'], $question['options'], $where);
                    $this->assertSame($question['options'], array_unique($question['options']), $where);
                    $this->assertNotEmpty($question['explanation'], $where);
                }
            }
        }
    }

    public function test_each_level_has_its_own_quiz_and_progress(): void
    {
        $this->actingAs(User::factory()->create());
        $junior = array_column(app(LessonLibrary::class)->levels('kafka')['junior']['quiz'], 'answer');

        $this->getJson('/api/lessons/kafka')->assertOk()
            ->assertJsonPath('data.levels.junior.completed', false)
            ->assertJsonMissingPath('data.levels.junior.quiz.0.answer')->assertJsonMissingPath('data.levels.junior.quiz.0.explanation');
        $this->postJson('/api/lessons/kafka/quiz', ['level' => 'junior', 'answers' => $junior])->assertOk()->assertJsonPath('data.passed', true);

        // Học thẳng mức sau không có nghĩa là đã xong mức cơ bản, và ngược lại.
        $this->getJson('/api/lessons/kafka')->assertJsonPath('data.completed', false)->assertJsonPath('data.levels.junior.completed', true)->assertJsonPath('data.levels.middle.completed', false);
        $this->postJson('/api/lessons/kafka/quiz', ['answers' => $this->answers('kafka')])->assertJsonPath('data.passed', true);
        $this->assertDatabaseCount('lesson_progress', 2);

        $kafka = collect($this->getJson('/api/lessons')->json('data'))->flatMap(fn (array $g) => $g['lessons'])->firstWhere('slug', 'kafka');
        $this->assertTrue($kafka['completed']);
        $this->assertSame(['junior'], $kafka['levels']);

        $this->postJson('/api/lessons/kafka/quiz', ['level' => 'senior', 'answers' => $junior])->assertJsonValidationErrorFor('level');
    }

    public function test_old_progress_counts_as_the_basic_level(): void
    {
        $migration = require database_path('migrations/2026_12_27_000001_add_level_to_lesson_progress.php');
        $migration->down();
        $user = User::factory()->create();
        DB::table('lesson_progress')->insert(['user_id' => $user->id, 'lesson_slug' => 'redis', 'best_score' => 5, 'completed_at' => now()]);
        $migration->up();

        $this->actingAs($user)->getJson('/api/lessons/redis')->assertJsonPath('data.completed', true)->assertJsonPath('data.levels.junior.completed', false);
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

    public function test_practice_work_is_saved_per_user(): void
    {
        $url = '/api/lessons/binary-search/practice/search';
        $this->putJson($url, ['solved' => true])->assertUnauthorized();

        $this->actingAs(User::factory()->create());
        $this->putJson($url, ['code' => 'function search() {}', 'solved' => true])->assertNoContent();
        $this->putJson($url, ['code' => 'đang sửa', 'solved' => false])->assertNoContent();
        $this->getJson('/api/lessons/binary-search')
            ->assertJsonPath('data.tasks.0.code', 'đang sửa')->assertJsonPath('data.tasks.0.solved', true)
            ->assertJsonPath('data.tasks.1.code', null)->assertJsonPath('data.tasks.1.solved', false);
        $this->putJson('/api/lessons/git/practice/first-commit', ['solved' => true])->assertNoContent();
        $this->getJson('/api/lessons/git')->assertJsonPath('data.drills.0.solved', true);
        $this->assertDatabaseCount('practice_progress', 2);

        $this->putJson('/api/lessons/binary-search/practice/khong-co', ['solved' => true])->assertNotFound();
        $this->putJson($url, ['code' => str_repeat('a', 20001), 'solved' => true])->assertUnprocessable();

        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create());
        $this->getJson('/api/lessons/binary-search')->assertJsonPath('data.tasks.0.solved', false);
    }

    public function test_every_practice_is_complete(): void
    {
        foreach (array_merge(...array_column(app(LessonLibrary::class)->groups(), 'lessons')) as $lesson) {
            $ids = array_column([...($lesson['tasks'] ?? []), ...($lesson['drills'] ?? [])], 'id');
            $this->assertSame($ids, array_unique($ids), $lesson['slug']);
            foreach ($lesson['tasks'] ?? [] as $task) {
                $this->assertStringContainsString("function {$task['fn']}(", $task['starter'], $task['id']);
                $this->assertGreaterThanOrEqual(4, count($task['tests']), $task['id']);
                $this->assertNotEmpty($task['hints'] && $task['why'] && $task['solution'], $task['id']);
            }
            foreach ($lesson['drills'] ?? [] as $drill) {
                $this->assertNotEmpty($drill['setup'] && $drill['solution'] && $drill['hints'] && $drill['why'], $drill['id']);
            }
        }
    }

    public function test_old_databases_move_git_questions_to_their_own_track(): void
    {
        $this->seed(QuestionSeeder::class);
        Question::whereIn('code', ['web-07', 'devops-01'])->update(['track' => 'devops', 'lesson' => 'git']);
        Question::where('code', 'dsa-05')->update(['lesson' => 'data-structures']);

        $migration = require database_path('migrations/2026_12_25_000008_create_practice_progress_table.php');
        $migration->down();
        $migration->up();

        $this->assertDatabaseHas('questions', ['code' => 'web-07', 'track' => 'git', 'lesson' => 'git-branch']);
        $this->assertDatabaseHas('questions', ['code' => 'devops-01', 'track' => 'git', 'lesson' => 'pull-request']);
        $this->assertDatabaseHas('questions', ['code' => 'dsa-05', 'lesson' => 'sorting']);
    }

    public function test_old_databases_get_corrected_key_points_but_keep_admin_edits(): void
    {
        $this->seed(QuestionSeeder::class);
        Question::where('code', 'laravel-01')->first()->update(['key_points' => ['Đi qua middleware', 'Ý quản trị viên tự viết']]);

        (require database_path('migrations/2026_12_25_000005_correct_question_key_points.php'))->up();

        $this->assertSame(['Đi qua middleware chung', 'Ý quản trị viên tự viết'], Question::where('code', 'laravel-01')->first()->key_points);
    }

    public function test_saved_code_always_fits_the_column(): void
    {
        $this->actingAs(User::factory()->create());
        $lesson = collect(app(LessonLibrary::class)->groups())->flatMap(fn (array $g) => $g['lessons'])->first(fn (array $l) => isset($l['tasks']));
        $url = "/api/lessons/{$lesson['slug']}/practice/{$lesson['tasks'][0]['id']}";

        // Mỗi biểu tượng nặng 4 byte. Bài dài nhất được nhận vẫn phải lưu được vào cột TEXT 65.535 byte của MySQL.
        $longest = str_repeat('😀', 16000);
        $this->assertLessThanOrEqual(65535, strlen($longest));
        $this->putJson($url, ['code' => $longest, 'solved' => false])->assertNoContent();
        $this->putJson($url, ['code' => $longest.'x', 'solved' => false])->assertJsonValidationErrorFor('code');
    }

    public function test_the_glossary_is_not_sent_again_when_unchanged(): void
    {
        $etag = $this->getJson('/api/glossary')->assertOk()->headers->get('ETag');
        $this->assertNotNull($etag);

        // Nginx nén nội dung nên đổi ETag sang dạng yếu, có W/ ở đầu.
        $this->withHeader('If-None-Match', "W/{$etag}")->getJson('/api/glossary')->assertStatus(304);
    }
}
