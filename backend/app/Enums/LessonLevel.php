<?php

namespace App\Enums;

/** Ba mức của một bài học. Mức sau đi tiếp từ mức trước, mỗi mức có bài kiểm tra và tiến độ riêng. */
enum LessonLevel: string
{
    case Basic = 'basic';
    case Junior = 'junior';
    case Middle = 'middle';
}
