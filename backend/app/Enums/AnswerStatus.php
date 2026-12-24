<?php

namespace App\Enums;

enum AnswerStatus: string
{
    case Grading = 'grading';
    case Graded = 'graded';
    case Skipped = 'skipped';
    case Failed = 'failed';

    /** Câu đã có điểm cuối cùng, tính được vào điểm buổi. */
    public function isFinal(): bool
    {
        return $this === self::Graded || $this === self::Skipped;
    }
}
