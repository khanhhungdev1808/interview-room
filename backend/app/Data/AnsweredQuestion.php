<?php

namespace App\Data;

/** Một câu đã chấm, rút gọn để đưa cho AI nhận xét cả buổi. */
final readonly class AnsweredQuestion
{
    /** @param  list<string>  $missing */
    public function __construct(
        public string $topic,
        public string $question,
        public int $score,
        public array $missing,
    ) {}
}
