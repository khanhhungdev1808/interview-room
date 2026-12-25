<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /** @var array<string, mixed> */
    protected $attributes = ['is_admin' => false];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
        ];
    }

    /** @return HasMany<LessonProgress, $this> */
    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }

    /** @return HasMany<PracticeProgress, $this> */
    public function practiceProgress(): HasMany
    {
        return $this->hasMany(PracticeProgress::class);
    }

    /** @return HasMany<Explanation, $this> */
    public function explanations(): HasMany
    {
        return $this->hasMany(Explanation::class);
    }

    /** @return HasMany<ReviewCard, $this> */
    public function reviewCards(): HasMany
    {
        return $this->hasMany(ReviewCard::class);
    }

    /** @return HasMany<InterviewSession, $this> */
    public function interviewSessions(): HasMany
    {
        return $this->hasMany(InterviewSession::class);
    }
}
