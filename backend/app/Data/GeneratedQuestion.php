<?php

namespace App\Data;

final readonly class GeneratedQuestion
{
    /** @param  list<string>  $keyPoints */
    public function __construct(
        public string $topic,
        public string $content,
        public array $keyPoints,
    ) {}
}
