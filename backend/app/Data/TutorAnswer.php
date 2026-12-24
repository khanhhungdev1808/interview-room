<?php

namespace App\Data;

use App\Exceptions\InterviewerException;

/** Câu trả lời của trợ giảng, chia phần để giao diện trình bày cho dễ đọc. */
final readonly class TutorAnswer
{
    /** @param  list<string>  $next */
    public function __construct(
        public string $short,
        public string $detail,
        public string $example,
        public array $next,
    ) {}

    /** @param  array<string, mixed>  $data */
    public static function fromArray(array $data): self
    {
        $answer = new self(
            Clean::text($data['short'] ?? ''),
            Clean::text($data['detail'] ?? ''),
            Clean::text($data['example'] ?? ''),
            array_slice(Clean::list($data['next'] ?? []), 0, 3),
        );

        return $answer->short !== '' ? $answer : throw new InterviewerException('AI không trả về lời giải thích.');
    }

    /** @return array{short: string, detail: string, example: string, next: list<string>} */
    public function toArray(): array
    {
        return ['short' => $this->short, 'detail' => $this->detail, 'example' => $this->example, 'next' => $this->next];
    }
}
