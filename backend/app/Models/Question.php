<?php

namespace App\Models;

use App\Enums\Language;
use App\Enums\Track;
use Database\Factories\QuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/** @property list<string> $key_points */
#[Fillable(['code', 'track', 'difficulty', 'topic', 'content', 'content_en', 'key_points', 'is_active', 'lesson'])]
class Question extends Model
{
    /** @use HasFactory<QuestionFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['track' => Track::class, 'difficulty' => 'integer', 'key_points' => 'array', 'is_active' => 'boolean'];
    }

    public function contentIn(Language $language): string
    {
        return $language === Language::English && filled($this->content_en) ? $this->content_en : $this->content;
    }
}
