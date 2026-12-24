<?php

namespace App\Models;

use App\Enums\Language;
use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\SessionStatus;
use App\Enums\SummaryStatus;
use App\Enums\Track;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['source', 'track', 'level', 'question_count', 'status', 'job_description', 'average_score', 'completed_at',
    'language', 'seconds_per_question', 'candidate_background', 'summary', 'summary_status', 'share_token'])]
class InterviewSession extends Model
{
    protected function casts(): array
    {
        return [
            'source' => SessionSource::class,
            'track' => Track::class,
            'level' => Level::class,
            'status' => SessionStatus::class,
            'language' => Language::class,
            'summary' => 'array',
            'summary_status' => SummaryStatus::class,
            'seconds_per_question' => 'integer',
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
            SessionSource::JobDescription => filled($this->job_description) ? 'Theo tin tuyển dụng' : 'Theo dự án của bạn',
            SessionSource::Review => 'Ôn đến hạn',
            SessionSource::Weak => 'Ôn câu yếu',
        };
    }
}
