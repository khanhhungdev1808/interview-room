<?php

namespace App\Services\Ai;

use App\Data\Clean;
use App\Exceptions\InterviewerException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** Gọi Gemini Interactions API, ép kết quả theo JSON schema. Có gói miễn phí nên hợp để tự luyện. */
class GeminiInterviewer extends AiInterviewer
{
    /** Google đổi cấu trúc API theo mốc này, nên ghi rõ để không bị đổi bất ngờ. */
    private const REVISION = '2026-05-20';

    public function __construct(
        private readonly string $apiKey,
        private readonly string $model,
        private readonly int $timeout,
        private readonly string $url = 'https://generativelanguage.googleapis.com',
    ) {}

    public function name(): string
    {
        return 'gemini';
    }

    protected function ask(string $instruction, array $input, array $properties, string $system = self::SYSTEM): array
    {
        try {
            $response = Http::withHeaders(['x-goog-api-key' => $this->apiKey, 'Api-Revision' => self::REVISION])
                ->timeout($this->timeout)
                ->post("{$this->url}/v1beta/interactions", [
                    'model' => $this->model,
                    'system_instruction' => $system,
                    'input' => self::prompt($instruction, $input),
                    'response_format' => ['type' => 'text', 'mime_type' => 'application/json', 'schema' => self::object($properties)],
                    'generation_config' => ['max_output_tokens' => 8192, 'thinking_level' => 'low'],
                    // Không nhờ Google lưu lại cuộc trao đổi để gọi tiếp, vì mỗi lần chấm là độc lập.
                    'store' => false,
                ]);
        } catch (ConnectionException $e) {
            throw new InterviewerException('Không kết nối được Gemini API.', previous: $e);
        }

        if ($response->status() === 429) {
            throw new InterviewerException('Gemini API báo hết lượt: '.Str::limit((string) $response->json('error.message'), 200));
        }
        if ($response->failed()) {
            throw new InterviewerException("Gemini API trả về lỗi {$response->status()}: ".Str::limit((string) $response->json('error.message'), 200));
        }
        if ($response->json('status') !== 'completed') {
            throw new InterviewerException('Gemini dừng giữa chừng: '.$response->json('status'));
        }

        // steps còn có bước suy nghĩ, chỉ bước model_output mới là câu trả lời.
        $text = '';
        foreach ((array) $response->json('steps') as $step) {
            if (! is_array($step) || ($step['type'] ?? null) !== 'model_output') {
                continue;
            }
            foreach ((array) ($step['content'] ?? []) as $block) {
                if (is_array($block) && ($block['type'] ?? null) === 'text') {
                    $text .= Clean::text($block['text'] ?? '');
                }
            }
        }

        return self::decode($text);
    }
}
