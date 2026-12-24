<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['question_id', 'position', 'topic', 'content', 'key_points'])]
class SessionQuestion extends Model
{
    protected function casts(): array
    {
        return ['position' => 'integer', 'key_points' => 'array'];
    }

    /** @return BelongsTo<InterviewSession, $this> */
    public function session(): BelongsTo
    {
        return $this->belongsTo(InterviewSession::class, 'interview_session_id');
    }

    /** @return HasOne<Answer, $this> */
    public function answer(): HasOne
    {
        return $this->hasOne(Answer::class);
    }
}
