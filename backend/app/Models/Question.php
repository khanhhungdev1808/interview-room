<?php

namespace App\Models;

use App\Enums\Track;
use Database\Factories\QuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['code', 'track', 'difficulty', 'topic', 'content', 'key_points'])]
class Question extends Model
{
    /** @use HasFactory<QuestionFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['track' => Track::class, 'difficulty' => 'integer', 'key_points' => 'array'];
    }
}
