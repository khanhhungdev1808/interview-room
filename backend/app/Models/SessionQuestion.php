<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** @property list<string> $key_points */
#[Fillable(['question_id', 'position', 'topic', 'content', 'key_points', 'lesson'])]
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

    /** @return BelongsTo<Question, $this> */
    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }

    /** @return HasOne<Answer, $this> */
    public function answer(): HasOne
    {
        return $this->hasOne(Answer::class);
    }

    /** Nhận ra cùng một câu hỏi qua nhiều buổi, kể cả khi hỏi bằng ngôn ngữ khác. */
    public function key(): string
    {
        return $this->question_id ? "bank:{$this->question_id}" : 'ai:'.sha1($this->content);
    }
}
