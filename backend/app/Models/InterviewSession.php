<?php

namespace App\Models;

use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\SessionStatus;
use App\Enums\Track;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['source', 'track', 'level', 'question_count', 'status', 'job_description', 'average_score', 'completed_at'])]
class InterviewSession extends Model
{
    protected function casts(): array
    {
        return [
            'source' => SessionSource::class,
            'track' => Track::class,
            'level' => Level::class,
            'status' => SessionStatus::class,
            'question_count' => 'integer',
            'average_score' => 'float',
            'completed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<SessionQuestion, $this> */
    public function questions(): HasMany
    {
        return $this->hasMany(SessionQuestion::class)->orderBy('position');
    }

    public function title(): string
    {
        return match ($this->source) {
            SessionSource::Bank => $this->track?->label() ?? 'Luyện tập',
            SessionSource::JobDescription => 'Theo tin tuyển dụng',
            SessionSource::Weak => 'Ôn câu yếu',
        };
    }
}
