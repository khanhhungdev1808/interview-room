<?php

namespace App\Jobs;

use App\Contracts\Interviewer;
use App\Enums\FollowUpStatus;
use App\Models\Answer;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class CommentFollowUp implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [5, 20];

    public int $timeout = 75;

    public function __construct(public readonly int $answerId, public readonly int $attempt) {}

    public function handle(Interviewer $interviewer): void
    {
        $answer = $this->current()->with('sessionQuestion.session')->first();
        if (! $answer) {
            return;
        }

        $comment = $interviewer->commentFollowUp(
            $answer->sessionQuestion->content,
            (string) $answer->follow_up_question,
            (string) $answer->follow_up_answer,
            $answer->sessionQuestion->session->level,
            $answer->sessionQuestion->session->language,
        );
        $this->current()->update(['follow_up_comment' => $comment, 'follow_up_status' => FollowUpStatus::Done]);
    }

    public function failed(?Throwable $e): void
    {
        $this->current()->update(['follow_up_status' => FollowUpStatus::Failed]);
    }

    /** @return Builder<Answer> */
    private function current(): Builder
    {
        return Answer::query()->whereKey($this->answerId)->where('attempt', $this->attempt)->where('follow_up_status', FollowUpStatus::Grading);
    }
}
