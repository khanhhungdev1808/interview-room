<?php

namespace Tests\Feature;

use App\Jobs\SummarizeSession;
use App\Models\Answer;
use App\Models\InterviewSession;
use App\Models\Question;
use App\Models\ReviewCard;
use App\Models\User;
use App\Services\ReviewScheduler;
use Database\Seeders\QuestionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PracticeFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Question::factory()->count(3)->sequence(fn ($s) => ['content_en' => "Question {$s->index}?"])->create();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    /** @return array<string, mixed> */
    private function start(array $overrides = []): array
    {
        return $this->postJson('/api/sessions', ['source' => 'bank', 'track' => 'vue', 'level' => 2, 'question_count' => 3, ...$overrides])
            ->assertCreated()->json('data');
    }

    /** @param  list<int>  $scores */
    private function finish(array $session, array $scores): array
    {
        foreach ($session['questions'] as $i => $question) {
            $this->interviewer->score = $scores[$i];
            $this->putJson("/api/sessions/{$session['id']}/questions/{$question['id']}/answer", ['content' => 'trả lời'])->assertAccepted();
        }

        return $this->postJson("/api/sessions/{$session['id']}/complete")->assertOk()->json('data');
    }

    /** @return array<string, array{?int, int, int}> */
    public static function boxes(): array
    {
        return [
            'lần đầu, yếu' => [null, 5, 0], 'lần đầu, đạt' => [null, 6, 1], 'lần đầu, tốt' => [null, 8, 2],
            'tốt thì lên hộp' => [2, 9, 3], 'đạt thì giữ hộp' => [3, 7, 3], 'yếu thì về đầu' => [4, 2, 0], 'không vượt hộp cuối' => [4, 10, 4],
        ];
    }

    #[DataProvider('boxes')]
    public function test_leitner_boxes(?int $current, int $score, int $expected): void
    {
        $this->assertSame($expected, app(ReviewScheduler::class)->nextBox($current, $score));
    }

    public function test_questions_come_back_when_due(): void
    {
        $this->travelTo('2026-12-01 03:00:00');
        $session = $this->start();
        $this->finish($session, [3, 7, 9]);
        $this->getJson('/api/stats')->assertJsonPath('data.due_count', 0);
        $this->postJson('/api/sessions', ['source' => 'review', 'level' => 2, 'question_count' => 3])->assertUnprocessable();

        $this->travelTo('2026-12-02 03:00:00');
        $this->getJson('/api/stats')->assertJsonPath('data.due_count', 1);
        $review = $this->start(['source' => 'review']);
        $this->assertSame([$session['questions'][0]['content']], array_column($review['questions'], 'content'));

        $this->finish($review, [9]);
        $this->getJson('/api/stats')->assertJsonPath('data.due_count', 0);
        $this->assertDatabaseCount('review_cards', 3);
    }

    public function test_deleting_a_session_keeps_the_schedule_of_questions_seen_elsewhere(): void
    {
        $first = $this->start();
        $this->finish($first, [9, 9, 9]);
        $second = $this->start();
        $this->finish($second, [9, 9, 3]);
        $boxes = $this->user->reviewCards()->orderBy('question_key')->pluck('box', 'question_key')->all();

        $this->deleteJson("/api/sessions/{$second['id']}")->assertNoContent();

        $this->assertSame($boxes, $this->user->reviewCards()->orderBy('question_key')->pluck('box', 'question_key')->all());
        // Thẻ phải trỏ về câu còn tồn tại, không thì đến hạn sẽ không mở được.
        $this->travelTo(now()->addDays(60));
        $this->assertCount(3, $this->start(['source' => 'review'])['questions']);
    }

    public function test_deleting_the_only_session_of_a_question_drops_its_card(): void
    {
        $session = $this->start();
        $this->finish($session, [9, 9, 9]);

        $this->deleteJson("/api/sessions/{$session['id']}")->assertNoContent();

        $this->assertDatabaseCount('review_cards', 0);
    }

    public function test_deleting_a_session_keeps_cards_of_ai_written_questions(): void
    {
        $body = ['source' => 'job_description', 'level' => 2, 'question_count' => 3, 'job_description' => str_repeat('Cần biết Laravel. ', 5)];
        $first = $this->postJson('/api/sessions', $body)->assertCreated()->json('data');
        $second = $this->postJson('/api/sessions', $body)->assertCreated()->json('data');
        $this->finish($this->getJson("/api/sessions/{$first['id']}")->json('data'), [9, 9, 9]);
        $this->finish($this->getJson("/api/sessions/{$second['id']}")->json('data'), [9, 9, 9]);
        $this->assertDatabaseCount('review_cards', 3);

        $this->deleteJson("/api/sessions/{$second['id']}")->assertNoContent();

        $this->assertDatabaseCount('review_cards', 3);
    }

    public function test_a_failed_summary_can_be_retried(): void
    {
        $session = $this->start();
        $this->finish($session, [9, 9, 9]);
        $url = "/api/sessions/{$session['id']}/summary";
        InterviewSession::query()->whereKey($session['id'])->update(['summary' => null, 'summary_status' => 'failed']);

        $this->postJson($url)->assertAccepted()->assertJsonPath('data.summary_status', 'done')->assertJsonPath('data.summary.overview', 'Nhận xét 3 câu.');

        // Đã có nhận xét thì gọi lại không tốn thêm lượt AI.
        Queue::fake();
        $this->postJson($url)->assertAccepted();
        Queue::assertNothingPushed();
        $this->actingAs(User::factory()->create())->postJson($url)->assertNotFound();
    }

    public function test_an_unfinished_session_has_no_summary_to_retry(): void
    {
        $session = $this->start();

        $this->postJson("/api/sessions/{$session['id']}/summary")->assertUnprocessable();
    }

    public function test_daily_ai_limit_only_counts_when_ai_is_on(): void
    {
        config(['interview.daily_limit' => 1]);
        $session = $this->start();
        $answer = fn (int $i) => $this->putJson("/api/sessions/{$session['id']}/questions/{$session['questions'][$i]['id']}/answer", ['content' => 'x']);

        $this->interviewer->ai = false;
        $answer(0)->assertAccepted();
        $answer(1)->assertAccepted();

        $this->interviewer->ai = true;
        $answer(0)->assertAccepted();
        $answer(1)->assertTooManyRequests()->assertHeader('Retry-After');
    }

    public function test_completing_twice_does_not_move_cards_twice(): void
    {
        $session = $this->start();
        $this->finish($session, [9, 9, 9]);
        $this->postJson("/api/sessions/{$session['id']}/complete")->assertOk();

        $this->assertSame([2, 2, 2], ReviewCard::pluck('box')->all());
    }

    public function test_streak_uses_vietnam_time(): void
    {
        // 23:30 UTC ngày 1 là 6:30 sáng ngày 2 ở Việt Nam.
        foreach (['2026-12-01 05:00:00', '2026-12-01 23:30:00', '2026-12-03 02:00:00'] as $at) {
            $this->travelTo($at);
            $this->finish($this->start(), [7, 7, 7]);
        }
        $this->getJson('/api/stats')->assertJsonPath('data.activity.streak', 3)->assertJsonPath('data.activity.practiced_today', true);

        $this->travelTo('2026-12-04 02:00:00');
        $this->getJson('/api/stats')->assertJsonPath('data.activity.streak', 3)->assertJsonPath('data.activity.practiced_today', false);
        $this->travelTo('2026-12-05 02:00:00');
        $this->getJson('/api/stats')->assertJsonPath('data.activity.streak', 0);
    }

    public function test_session_gets_a_summary_after_completion(): void
    {
        $result = $this->finish($this->start(), [7, 7, 7]);

        $this->assertSame('done', $result['summary_status']);
        $this->assertSame('Nhận xét 3 câu.', $result['summary']['overview']);
    }

    public function test_no_summary_when_everything_was_skipped_or_without_ai(): void
    {
        Queue::fake([SummarizeSession::class]);
        $session = $this->start();
        foreach ($session['questions'] as $question) {
            $this->postJson("/api/sessions/{$session['id']}/questions/{$question['id']}/skip")->assertOk();
        }
        $this->postJson("/api/sessions/{$session['id']}/complete")->assertJsonPath('data.summary_status', null);

        $this->interviewer->ai = false;
        $this->finish($this->start(), [7, 7, 7]);
        Queue::assertNothingPushed();
    }

    public function test_english_interview(): void
    {
        $session = $this->start(['language' => 'en', 'seconds_per_question' => 120]);
        $this->assertStringStartsWith('Question', $session['questions'][0]['content']);
        $this->assertSame(120, $session['seconds_per_question']);

        $result = $this->finish($session, [3, 7, 7]);
        $this->assertNotEmpty($result['questions'][0]['answer']['feedback']['english']);

        // Ôn lại bằng tiếng Việt vẫn nhận ra đúng câu cũ.
        $weak = $this->start(['source' => 'weak', 'language' => 'vi']);
        $this->assertCount(1, $weak['questions']);
        $this->assertStringStartsNotWith('Question', $weak['questions'][0]['content']);
    }

    public function test_ai_only_features_are_refused_without_ai(): void
    {
        $this->interviewer->ai = false;
        $base = ['level' => 2, 'question_count' => 3];

        $this->postJson('/api/sessions', [...$base, 'source' => 'bank', 'track' => 'vue', 'language' => 'en'])->assertUnprocessable();
        $this->postJson('/api/sessions', [...$base, 'source' => 'job_description', 'job_description' => str_repeat('Cần Vue. ', 9)])->assertUnprocessable();
    }

    public function test_questions_can_be_written_from_the_candidates_own_project(): void
    {
        $base = ['source' => 'job_description', 'level' => 2, 'question_count' => 3];
        $this->postJson('/api/sessions', $base)->assertJsonValidationErrorFor('job_description');

        $session = $this->start([...$base, 'candidate_background' => str_repeat('Tôi làm web luyện thi. ', 4)]);
        $this->assertSame('Theo dự án của bạn', $session['title']);
        $this->assertCount(3, $this->getJson("/api/sessions/{$session['id']}")->json('data.questions'));
    }

    public function test_sharing_and_revoking_a_result(): void
    {
        $session = $this->start();
        $this->postJson("/api/sessions/{$session['id']}/share")->assertUnprocessable();
        $this->finish($session, [7, 7, 7]);
        InterviewSession::query()->update(['job_description' => 'bí mật']);
        Answer::firstOrFail()->revisions()->create(['attempt' => 0, 'content' => 'bản nộp hỏng trước đó', 'score' => 1]);

        $token = $this->postJson("/api/sessions/{$session['id']}/share")->assertOk()->json('data.share_token');
        $this->postJson("/api/sessions/{$session['id']}/share")->assertJsonPath('data.share_token', $token);

        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $shared = $this->getJson("/api/shared/{$token}")->assertOk()->assertJsonCount(3, 'data.questions');
        $this->assertStringNotContainsString('bí mật', json_encode($shared->json(), JSON_UNESCAPED_UNICODE));
        $this->assertStringNotContainsString($this->user->email, (string) $shared->getContent());
        $shared->assertJsonMissingPath('data.questions.0.answer.revisions');

        $this->actingAs(User::factory()->create())->deleteJson("/api/sessions/{$session['id']}/share")->assertNotFound();
        $this->actingAs($this->user)->deleteJson("/api/sessions/{$session['id']}/share")->assertNoContent();
        $this->getJson("/api/shared/{$token}")->assertNotFound();
    }

    public function test_questions_carry_the_lesson_to_review_and_old_databases_are_backfilled(): void
    {
        Question::query()->update(['lesson' => 'vue']);
        $this->assertSame('vue', $this->start()['questions'][0]['lesson']);

        $this->seed(QuestionSeeder::class);
        Question::where('code', 'sql-04')->update(['lesson' => null, 'content' => 'Admin đã sửa']);
        $this->seed(QuestionSeeder::class);
        $question = Question::firstWhere('code', 'sql-04');
        $this->assertSame(['index', 'Admin đã sửa'], [$question->lesson, $question->content]);
    }
}
