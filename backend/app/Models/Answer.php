<?php

namespace App\Models;

use App\Enums\AnswerStatus;
use App\Enums\FollowUpStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'session_question_id', 'content', 'duration_seconds', 'status', 'attempt', 'score', 'feedback', 'graded_by', 'graded_at',
    'follow_up_question', 'follow_up_answer', 'follow_up_comment', 'follow_up_status',
])]
class Answer extends Model
{
    protected function casts(): array
    {
        return [
            'status' => AnswerStatus::class,
            'follow_up_status' => FollowUpStatus::class,
            'feedback' => 'array',
            'score' => 'integer',
            'attempt' => 'integer',
            'duration_seconds' => 'integer',
            'graded_at' => 'datetime',
        ];
    }

    /** @return HasMany<AnswerRevision, $this> */
    public function revisions(): HasMany
    {
        return $this->hasMany(AnswerRevision::class)->orderBy('attempt');
    }

    /** @return BelongsTo<SessionQuestion, $this> */
    public function sessionQuestion(): BelongsTo
    {
        return $this->belongsTo(SessionQuestion::class);
    }
}
