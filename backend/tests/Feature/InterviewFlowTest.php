<?php

namespace Tests\Feature;

use App\Enums\AnswerStatus;
use App\Jobs\CommentFollowUp;
use App\Jobs\GenerateSessionQuestions;
use App\Jobs\GradeAnswer;
use App\Models\Answer;
use App\Models\InterviewSession;
use App\Models\Question;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class InterviewFlowTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Question::factory()->count(5)->create();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    /** @return array<string, mixed> */
    private function start(array $overrides = []): array
    {
        return $this->postJson('/api/sessions', [
            'source' => 'bank', 'track' => 'vue', 'level' => 2, 'question_count' => 3, ...$overrides,
        ])->assertCreated()->json('data');
    }

    private function answerUrl(array $session, int $index = 0): string
    {
        return "/api/sessions/{$session['id']}/questions/{$session['questions'][$index]['id']}";
    }

    public function test_a_full_interview_from_start_to_stats(): void
    {
        $session = $this->start();
        $this->assertCount(3, $session['questions']);

        $this->putJson($this->answerUrl($session, 0).'/answer', ['content' => 'ref cần value'])->assertAccepted();
        $this->putJson($this->answerUrl($session, 1).'/answer', ['content' => 'reactive'])->assertAccepted();
        $this->postJson($this->answerUrl($session, 2).'/skip')->assertOk()->assertJsonPath('data.answer.score', 0);

        $this->postJson("/api/sessions/{$session['id']}/complete")->assertOk()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.average_score', 4.7);

        $this->getJson('/api/stats')->assertOk()
            ->assertJsonPath('data.sessions_count', 1)
            ->assertJsonPath('data.recent_average', 4.7)
            ->assertJsonPath('data.topics.0.average', 4.7)
            ->assertJsonPath('data.weak_count', 1);
    }

    public function test_key_points_stay_hidden_until_the_question_is_graded(): void
    {
        $session = $this->start();
        $this->assertArrayNotHasKey('key_points', $session['questions'][0]);

        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref'])
            ->assertJsonPath('data.answer.status', 'graded')
            ->assertJsonCount(2, 'data.key_points');
    }

    public function test_submitting_queues_the_grading_job(): void
    {
        Queue::fake();
        $session = $this->start();

        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref'])->assertAccepted()->assertJsonPath('data.answer.status', 'grading');
        Queue::assertPushed(GradeAnswer::class, 1);

        // Bấm nộp hai lần không tạo thêm job.
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref'])->assertUnprocessable();
        Queue::assertPushed(GradeAnswer::class, 1);
    }

    public function test_a_stale_grading_job_does_not_overwrite_a_newer_answer(): void
    {
        Queue::fake();
        $session = $this->start();
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'cũ']);
        $answer = Answer::first();
        $answer->update(['attempt' => 2]);

        (new GradeAnswer($answer->id, 1))->handle($this->interviewer);
        $this->assertSame(AnswerStatus::Grading, $answer->fresh()->status);

        (new GradeAnswer($answer->id, 2))->handle($this->interviewer);
        $this->assertSame(AnswerStatus::Graded, $answer->fresh()->status);
    }

    public function test_a_failed_grading_can_be_resubmitted(): void
    {
        Queue::fake();
        $session = $this->start();
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref']);
        $answer = Answer::first();
        (new GradeAnswer($answer->id, 1))->failed(null);
        $this->assertSame(AnswerStatus::Failed, $answer->fresh()->status);

        $this->postJson("/api/sessions/{$session['id']}/complete")->assertUnprocessable();
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref lần hai'])->assertAccepted();
        $this->assertSame(2, $answer->fresh()->attempt);
    }

    public function test_answering_again_replaces_the_score_and_follow_up(): void
    {
        $session = $this->start();
        $url = $this->answerUrl($session);
        $this->putJson($url.'/answer', ['content' => 'ref']);
        $this->postJson($url.'/follow-up', ['content' => 'vì proxy'])->assertAccepted()->assertJsonPath('data.answer.follow_up.comment', 'Nhận xét thêm.');
        $this->postJson($url.'/follow-up', ['content' => 'lần nữa'])->assertUnprocessable();

        $this->interviewer->score = 9;
        $this->putJson($url.'/answer', ['content' => 'ref đầy đủ hơn'])
            ->assertJsonPath('data.answer.score', 9)
            ->assertJsonPath('data.answer.follow_up.comment', null);
        $this->assertDatabaseCount('answers', 1);
        $this->getJson("/api/sessions/{$session['id']}")->assertJsonPath('data.questions.0.answer.revisions', [['attempt' => 1, 'content' => 'ref', 'score' => 7]]);
    }

    public function test_a_completed_session_is_locked_and_completing_twice_is_safe(): void
    {
        $session = $this->start();
        foreach ([0, 1, 2] as $i) {
            $this->putJson($this->answerUrl($session, $i).'/answer', ['content' => 'ref']);
        }
        $first = $this->postJson("/api/sessions/{$session['id']}/complete")->assertOk()->json('data.completed_at');
        $this->travel(5)->minutes();
        $this->postJson("/api/sessions/{$session['id']}/complete")->assertOk()->assertJsonPath('data.completed_at', $first);

        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'sửa'])->assertUnprocessable();
    }

    public function test_other_users_get_404(): void
    {
        $session = $this->start();
        $this->actingAs(User::factory()->create());

        $this->getJson("/api/sessions/{$session['id']}")->assertNotFound();
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'x'])->assertNotFound();
        $this->postJson("/api/sessions/{$session['id']}/complete")->assertNotFound();
        $this->deleteJson("/api/sessions/{$session['id']}")->assertNotFound();
        $this->assertDatabaseCount('interview_sessions', 1);
    }

    public function test_a_question_from_another_session_is_not_found(): void
    {
        $a = $this->start();
        $b = $this->start();

        $this->putJson("/api/sessions/{$a['id']}/questions/{$b['questions'][0]['id']}/answer", ['content' => 'x'])->assertNotFound();
    }

    public function test_weak_session_only_contains_questions_under_six(): void
    {
        $session = $this->start();
        $this->putJson($this->answerUrl($session, 0).'/answer', ['content' => 'tốt']);
        $this->interviewer->score = 3;
        $this->putJson($this->answerUrl($session, 1).'/answer', ['content' => 'yếu']);
        $this->interviewer->score = 8;
        $this->putJson($this->answerUrl($session, 2).'/answer', ['content' => 'tốt']);
        $this->postJson("/api/sessions/{$session['id']}/complete");

        $weak = $this->start(['source' => 'weak', 'track' => null]);
        $this->assertSame([$session['questions'][1]['content']], array_column($weak['questions'], 'content'));
    }

    public function test_weak_session_without_history_is_rejected(): void
    {
        $this->postJson('/api/sessions', ['source' => 'weak', 'level' => 2, 'question_count' => 3])->assertUnprocessable();
        $this->assertDatabaseCount('interview_sessions', 0);
    }

    public function test_job_description_session_gets_generated_questions(): void
    {
        $id = $this->start(['source' => 'job_description', 'job_description' => str_repeat('Cần Laravel và Vue. ', 5)])['id'];

        $this->getJson("/api/sessions/{$id}")->assertJsonPath('data.status', 'in_progress')->assertJsonCount(3, 'data.questions');
    }

    public function test_a_session_whose_questions_cannot_be_written_is_marked_failed(): void
    {
        Queue::fake();
        $id = $this->start(['source' => 'job_description', 'job_description' => str_repeat('Cần Laravel và Vue. ', 5)])['id'];
        (new GenerateSessionQuestions($id))->failed(null);
        $this->getJson("/api/sessions/{$id}")->assertJsonPath('data.status', 'failed');

        // Job chạy lại muộn cũng không làm buổi đã hỏng sống dậy.
        (new GenerateSessionQuestions($id))->handle($this->interviewer);
        $this->getJson("/api/sessions/{$id}")->assertJsonPath('data.status', 'failed')->assertJsonCount(0, 'data.questions');
    }

    public function test_a_failed_follow_up_comment_can_be_sent_again(): void
    {
        $session = $this->start();
        $url = $this->answerUrl($session);
        $this->putJson($url.'/answer', ['content' => 'ref'])->assertAccepted();
        Queue::fake();
        $this->postJson($url.'/follow-up', ['content' => 'vì proxy'])->assertJsonPath('data.answer.follow_up.status', 'grading');
        (new CommentFollowUp(Answer::firstOrFail()->id, 1))->failed(null);
        $this->getJson("/api/sessions/{$session['id']}")->assertJsonPath('data.questions.0.answer.follow_up.status', 'failed');

        $this->postJson($url.'/follow-up', ['content' => 'vì proxy, lần hai'])->assertAccepted()->assertJsonPath('data.answer.follow_up.status', 'grading');
        Queue::assertPushed(CommentFollowUp::class, 2);
    }

    public function test_skipping_a_graded_answer_keeps_the_old_version(): void
    {
        $session = $this->start();
        $this->putJson($this->answerUrl($session).'/answer', ['content' => 'ref'])->assertAccepted();
        $this->postJson($this->answerUrl($session).'/skip')->assertOk()
            ->assertJsonPath('data.answer.score', 0)
            ->assertJsonPath('data.answer.revisions.0.content', 'ref')
            ->assertJsonPath('data.answer.revisions.0.score', 7);
    }

    public function test_daily_ai_limit_is_enforced_per_user(): void
    {
        config(['interview.daily_limit' => 1]);
        $session = $this->start();
        $this->putJson($this->answerUrl($session, 0).'/answer', ['content' => 'ref'])->assertAccepted();
        $this->putJson($this->answerUrl($session, 1).'/answer', ['content' => 'ref'])->assertTooManyRequests();
    }

    public function test_changing_the_bank_does_not_change_history(): void
    {
        $session = $this->start();
        Question::query()->update(['content' => 'Đã sửa']);

        $this->assertNotSame('Đã sửa', InterviewSession::find($session['id'])->questions->first()->content);
    }

    public function test_input_is_validated(): void
    {
        $this->postJson('/api/sessions', ['source' => 'bank', 'track' => 'cobol', 'level' => 9, 'question_count' => 100])
            ->assertUnprocessable()->assertJsonValidationErrors(['track', 'level', 'question_count']);
        $this->putJson($this->answerUrl($this->start()).'/answer', ['content' => ''])->assertUnprocessable();
    }
}
