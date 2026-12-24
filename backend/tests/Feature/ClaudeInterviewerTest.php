<?php

namespace Tests\Feature;

use App\Enums\Level;
use App\Exceptions\InterviewerException;
use App\Services\Ai\ClaudeInterviewer;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ClaudeInterviewerTest extends TestCase
{
    private function claude(): ClaudeInterviewer
    {
        return new ClaudeInterviewer('test-key', 'test-model', '2026-10-21', 5);
    }

    private function reply(mixed $data, string $stop = 'end_turn'): void
    {
        Http::fake(['api.anthropic.com/*' => Http::response([
            'stop_reason' => $stop,
            'content' => [['type' => 'thinking', 'thinking' => ''], ['type' => 'text', 'text' => is_string($data) ? $data : json_encode($data)]],
        ])]);
    }

    public function test_it_sends_a_schema_and_reads_the_grade(): void
    {
        $this->reply(['score' => 14, 'verdict' => 'Tốt', 'good' => ['a', ''], 'missing' => [], 'wrong' => [], 'model_answer' => 'm', 'follow_up' => 'f']);

        $result = $this->claude()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher);

        $this->assertSame(10, $result->score);
        $this->assertSame(['a'], $result->good);
        Http::assertSent(fn (Request $r) => $r->hasHeader('x-api-key', 'test-key')
            && $r['output_config']['format']['type'] === 'json_schema'
            && str_contains($r['messages'][0]['content'], 'Fresher'));
    }

    public function test_bad_replies_become_interviewer_exceptions(): void
    {
        $cases = [
            fn () => $this->reply('không phải JSON'),
            fn () => $this->reply(['verdict' => 'thiếu điểm']),
            fn () => $this->reply(['score' => 5], 'max_tokens'),
            fn () => Http::fake(['*' => Http::response(['error' => ['message' => 'quá tải']], 529)]),
        ];
        foreach ($cases as $arrange) {
            Http::swap(new Factory);
            $arrange();
            try {
                $this->claude()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher);
                $this->fail('Phải ném lỗi.');
            } catch (InterviewerException) {
                $this->addToAssertionCount(1);
            }
        }
    }

    public function test_it_drops_incomplete_generated_questions(): void
    {
        $this->reply(['questions' => [
            ['topic' => 'API', 'content' => 'REST là gì?', 'key_points' => ['a']],
            ['topic' => 'API', 'content' => '', 'key_points' => ['a']],
        ]]);

        $this->assertCount(1, $this->claude()->questionsFor('tin', Level::Junior, 3));
    }
}
