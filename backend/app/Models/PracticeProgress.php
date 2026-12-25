<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** Bài làm phần thực hành của một bài học: viết code hoặc gõ lệnh Git. */
#[Fillable(['lesson_slug', 'practice_id', 'code', 'solved_at'])]
class PracticeProgress extends Model
{
    protected $table = 'practice_progress';

    protected function casts(): array
    {
        return ['solved_at' => 'datetime'];
    }
}
