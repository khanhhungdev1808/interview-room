<?php

namespace Tests\Feature;

use App\Contracts\Interviewer;
use App\Data\TutorRequest;
use App\Enums\Language;
use App\Enums\Level;
use App\Exceptions\InterviewerException;
use App\Providers\AppServiceProvider;
use App\Services\Ai\ClaudeInterviewer;
use App\Services\Ai\GeminiInterviewer;
use App\Services\Ai\OfflineInterviewer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Env;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GeminiInterviewerTest extends TestCase
{
    private function gemini(): GeminiInterviewer
    {
        return new GeminiInterviewer('test-key', 'test-model', 5);
    }

    private function reply(mixed $data, string $status = 'completed'): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'status' => $status,
            'steps' => [
                ['type' => 'thought', 'signature' => 'x'],
                ['type' => 'model_output', 'content' => [['type' => 'text', 'text' => is_string($data) ? $data : json_encode($data)]]],
            ],
        ])]);
    }

    public function test_it_sends_a_schema_and_reads_the_grade(): void
    {
        $this->reply(['score' => 7, 'verdict' => 'Tốt', 'good' => ['a'], 'follow_up' => 'f']);

        $result = $this->gemini()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);

        $this->assertSame(7, $result->score);
        $this->assertSame('f', $result->followUp);
        Http::assertSent(fn (Request $r) => $r->url() === 'https://generativelanguage.googleapis.com/v1beta/interactions'
            && $r->hasHeader('x-goog-api-key', 'test-key')
            && $r['response_format']['mime_type'] === 'application/json'
            && in_array('score', $r['response_format']['schema']['required'], true)
            && $r['store'] === false
            && str_contains($r['input'], 'Fresher'));
    }

    public function test_the_tutor_uses_its_own_instructions(): void
    {
        $this->reply(['short' => 'Là dấu trang.', 'detail' => '', 'example' => '', 'next' => []]);

        $this->assertSame('Là dấu trang.', $this->gemini()->explain(new TutorRequest('Offset là gì?', '', null))->short);
        Http::assertSent(fn (Request $r) => str_contains($r['system_instruction'], 'trợ giảng'));
    }

    public function test_a_lost_connection_becomes_an_interviewer_exception(): void
    {
        Http::fake(fn () => throw new ConnectionException('mất mạng'));

        $this->expectException(InterviewerException::class);
        $this->expectExceptionMessage('Không kết nối được Gemini API.');
        $this->gemini()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);
    }

    public function test_bad_replies_become_interviewer_exceptions(): void
    {
        $cases = [
            'JSON không hợp lệ' => fn () => $this->reply('không phải JSON'),
            'dừng giữa chừng' => fn () => $this->reply(['score' => 5], 'incomplete'),
            'hết lượt' => fn () => Http::fake(['*' => Http::response(['error' => ['message' => 'quota']], 429)]),
            'lỗi 400: khoá sai' => fn () => Http::fake(['*' => Http::response(['error' => ['message' => 'khoá sai']], 400)]),
        ];
        foreach ($cases as $message => $arrange) {
            Http::swap(new Factory);
            $arrange();
            try {
                $this->gemini()->grade('Hỏi?', ['ý'], 'đáp', Level::Fresher, Language::Vietnamese);
                $this->fail('Phải ném lỗi.');
            } catch (InterviewerException $e) {
                $this->assertStringContainsString($message, $e->getMessage());
            }
        }
    }

    public function test_the_filled_in_key_decides_which_ai_grades(): void
    {
        $cases = [
            [['', '', ''], OfflineInterviewer::class],
            [['', 'g', ''], GeminiInterviewer::class],
            [['a', '', ''], ClaudeInterviewer::class],
            [['a', 'g', ''], ClaudeInterviewer::class],
            [['a', 'g', 'gemini'], GeminiInterviewer::class],
        ];
        $names = ['ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'INTERVIEW_DRIVER'];
        $env = Env::getRepository();
        $before = array_map($env->get(...), $names);
        try {
            foreach ($cases as [$values, $class]) {
                foreach ($names as $i => $name) {
                    $_ENV[$name] = $_SERVER[$name] = $values[$i];
                }
                config(['interview' => require config_path('interview.php')]);
                // Test khác dùng bản giả, ở đây đăng ký lại bản thật để xem nó chọn AI nào.
                (new AppServiceProvider($this->app))->register();
                $this->assertInstanceOf($class, $this->app->make(Interviewer::class));
            }
        } finally {
            foreach ($names as $i => $name) {
                if ($before[$i] === null) {
                    unset($_ENV[$name], $_SERVER[$name]);
                } else {
                    $_ENV[$name] = $_SERVER[$name] = $before[$i];
                }
            }
        }
    }
}
