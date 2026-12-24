<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['attempt', 'content', 'score'])]
class AnswerRevision extends Model
{
    protected function casts(): array
    {
        return ['attempt' => 'integer', 'score' => 'integer'];
    }
}
