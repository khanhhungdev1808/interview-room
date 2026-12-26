<?php

namespace App\Enums;

/** Giá trị số trùng với thang độ khó của câu hỏi (1 đến 4). */
enum Level: int
{
    case Intern = 1;
    case Fresher = 2;
    case Junior = 3;
    case Middle = 4;

    public function label(): string
    {
        return match ($this) {
            self::Intern => 'Thực tập',
            self::Fresher => 'Fresher',
            self::Junior => 'Junior',
            self::Middle => 'Middle',
        };
    }
}
