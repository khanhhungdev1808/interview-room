<?php

namespace App\Data;

/** Mọi thứ trợ giảng cần biết để giải thích đúng chỗ người học đang vướng. */
final readonly class TutorRequest
{
    /**
     * @param  array<string, mixed>|null  $lesson  Nội dung bài đang mở
     * @param  list<array{question: string, answer: string}>  $history  Các câu vừa hỏi trong cùng bài
     */
    public function __construct(
        public string $question,
        public string $passage,
        public ?array $lesson,
        public array $history = [],
    ) {}
}
