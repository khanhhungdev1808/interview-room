<?php

namespace Tests\Feature;

use App\Data\AnsweredQuestion;
use App\Data\SessionOptions;
use App\Data\TutorRequest;
use App\Enums\Language;
use App\Enums\Level;
use App\Exceptions\InterviewerException;
use App\Services\Ai\ClaudeInterviewer;
use Illuminate\Http\Client\ConnectionException;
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

        $result = $this->claude()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);

        $this->assertSame(10, $result->score);
        $this->assertSame(['a'], $result->good);
        Http::assertSent(fn (Request $r) => $r->hasHeader('x-api-key', 'test-key')
            && $r['output_config']['format']['type'] === 'json_schema'
            && str_contains($r['messages'][0]['content'], 'Fresher'));
    }

    public function test_a_lost_connection_becomes_an_interviewer_exception(): void
    {
        Http::fake(fn () => throw new ConnectionException('mất mạng'));

        $this->expectException(InterviewerException::class);
        $this->expectExceptionMessage('Không kết nối được Claude API.');
        $this->claude()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);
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
                $this->claude()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);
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

        $this->assertCount(1, $this->claude()->questionsFor('tin', '', new SessionOptions(Level::Junior, 3)));
    }

    public function test_english_interviews_ask_for_language_feedback(): void
    {
        $this->reply(['score' => 7, 'verdict' => 'Ổn', 'english' => ['"I am agree" → "I agree"']]);

        $result = $this->claude()->grade('What is REST?', ['ý'], 'I am agree', Level::Fresher, Language::English);

        $this->assertSame(['"I am agree" → "I agree"'], $result->feedback()['english']);
        Http::assertSent(fn (Request $r) => in_array('english', $r['output_config']['format']['schema']['required'], true));
    }

    public function test_it_reads_a_session_summary_and_drops_broken_priorities(): void
    {
        $this->reply(['overview' => 'Khá ổn.', 'strengths' => ['SQL'], 'priorities' => [['topic' => 'Vue', 'action' => 'Làm lại todo app'], ['topic' => 'x'], 'sai']]);

        $summary = $this->claude()->summarize([new AnsweredQuestion('Vue', '?', 4, ['ý'])], Level::Fresher);

        $this->assertSame([['topic' => 'Vue', 'action' => 'Làm lại todo app']], $summary->priorities);
    }

    public function test_annotations_must_quote_the_answer_word_for_word(): void
    {
        $this->reply(['score' => 5, 'annotations' => [
            ['quote' => 'rollback mọi lỗi', 'kind' => 'wrong', 'comment' => 'Chưa đúng', 'fix' => 'RuntimeException'],
            ['quote' => 'rollback mọi lỗi', 'kind' => 'good', 'comment' => 'trùng', 'fix' => ''],
            ['quote' => 'đoạn không có thật', 'kind' => 'good', 'comment' => '', 'fix' => ''],
            ['quote' => 'dùng proxy', 'kind' => 'lạ', 'comment' => '', 'fix' => ''],
        ]]);

        $result = $this->claude()->grade('?', ['ý'], 'Spring dùng proxy, rollback mọi lỗi.', Level::Fresher, Language::Vietnamese);

        $this->assertSame(
            [['quote' => 'rollback mọi lỗi', 'kind' => 'wrong', 'comment' => 'Chưa đúng', 'fix' => 'RuntimeException']],
            $result->feedback()['annotations'],
        );
    }

    public function test_the_tutor_gets_the_lesson_and_answers_in_parts(): void
    {
        $this->reply(['short' => 'Là dấu trang.', 'detail' => 'Kỹ hơn', 'example' => 'Đọc truyện', 'next' => ['a', 'b', 'c', 'd']]);
        $answer = $this->claude()->explain(new TutorRequest('Offset là gì?', 'Offset', ['title' => 'Kafka', 'quiz' => ['đáp án']], [['question' => 'Trước đó', 'answer' => 'x']]));

        $this->assertSame('Là dấu trang.', $answer->short);
        $this->assertSame(['a', 'b', 'c'], $answer->next);
        Http::assertSent(fn (Request $r) => str_contains($r['system'], 'trợ giảng')
            && str_contains($r['messages'][0]['content'], 'Kafka')
            && str_contains($r['messages'][0]['content'], 'Trước đó')
            && ! str_contains($r['messages'][0]['content'], 'đáp án'));

        Http::swap(new Factory);
        $this->reply(['short' => ' ', 'detail' => '', 'example' => '', 'next' => []]);
        $this->expectException(InterviewerException::class);
        $this->claude()->explain(new TutorRequest('?', '', null));
    }
}
