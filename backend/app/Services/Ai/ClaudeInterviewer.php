<?php

namespace App\Services\Ai;

use App\Data\Clean;
use App\Exceptions\InterviewerException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** Gọi Claude Messages API, ép kết quả theo JSON schema (structured outputs). */
class ClaudeInterviewer extends AiInterviewer
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $model,
        private readonly string $version,
        private readonly int $timeout,
        private readonly string $url = 'https://api.anthropic.com',
    ) {}

    public function name(): string
    {
        return 'claude';
    }

    protected function ask(string $instruction, array $input, array $properties, string $system = self::SYSTEM): array
    {
        try {
            $response = Http::withHeaders(['x-api-key' => $this->apiKey, 'anthropic-version' => $this->version])
                ->timeout($this->timeout)
                ->post("{$this->url}/v1/messages", [
                    'model' => $this->model,
                    'max_tokens' => 4096,
                    'system' => $system,
                    'messages' => [[
                        'role' => 'user',
                        'content' => self::prompt($instruction, $input),
                    ]],
                    'output_config' => ['format' => ['type' => 'json_schema', 'schema' => self::object($properties)]],
                ]);
        } catch (ConnectionException $e) {
            throw new InterviewerException('Không kết nối được Claude API.', previous: $e);
        }

        if ($response->failed()) {
            throw new InterviewerException("Claude API trả về lỗi {$response->status()}: ".Str::limit((string) $response->json('error.message'), 200));
        }
        if ($response->json('stop_reason') !== 'end_turn') {
            throw new InterviewerException('Claude dừng giữa chừng: '.$response->json('stop_reason'));
        }

        // Trước phần chữ có thể là các khối khác (ví dụ suy nghĩ), nên lấy khối text cuối cùng.
        $text = '';
        foreach ((array) $response->json('content') as $block) {
            if (is_array($block) && ($block['type'] ?? null) === 'text') {
                $text = Clean::text($block['text'] ?? '');
            }
        }

        return self::decode($text);
    }
}
