<?php

namespace App\Data;

use App\Enums\Language;
use App\Enums\Level;

/** Những lựa chọn chung cho mọi kiểu buổi phỏng vấn. */
final readonly class SessionOptions
{
    public function __construct(
        public Level $level,
        public int $count,
        public Language $language = Language::Vietnamese,
        public ?int $secondsPerQuestion = null,
    ) {}
}
