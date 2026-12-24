<?php

namespace App\Models;

use App\Enums\ExplanationStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** Một lần người học hỏi trợ giảng. */
#[Fillable(['lesson', 'passage', 'question', 'status', 'answer'])]
class Explanation extends Model
{
    protected function casts(): array
    {
        return ['status' => ExplanationStatus::class, 'answer' => 'array'];
    }
}
