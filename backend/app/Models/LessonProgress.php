<?php

namespace App\Models;

use App\Enums\LessonLevel;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['lesson_slug', 'level', 'best_score', 'completed_at'])]
class LessonProgress extends Model
{
    protected $table = 'lesson_progress';

    protected function casts(): array
    {
        return ['level' => LessonLevel::class, 'best_score' => 'integer', 'completed_at' => 'datetime'];
    }
}
