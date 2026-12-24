<?php

namespace App\Jobs;

use App\Contracts\Interviewer;
use App\Data\SessionOptions;
use App\Enums\SessionStatus;
use App\Models\InterviewSession;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Throwable;

class GenerateSessionQuestions implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [5, 20];

    public int $timeout = 75;

    public function __construct(public readonly int $sessionId) {}

    public function handle(Interviewer $interviewer): void
    {
        $session = InterviewSession::find($this->sessionId);
        if ($session?->status !== SessionStatus::Preparing) {
            return;
        }

        $questions = $interviewer->questionsFor((string) $session->job_description, (string) $session->candidate_background, new SessionOptions(
            $session->level, $session->question_count, $session->language,
        ));

        DB::transaction(function () use ($questions) {
            $session = InterviewSession::query()->lockForUpdate()->find($this->sessionId);
            if ($session?->status !== SessionStatus::Preparing) {
                return;
            }
            foreach ($questions as $i => $question) {
                $session->questions()->create([
                    'position' => $i + 1,
                    'topic' => $question->topic,
                    'content' => $question->content,
                    'key_points' => $question->keyPoints,
                ]);
            }
            $session->update(['status' => SessionStatus::InProgress, 'question_count' => count($questions)]);
        });
    }

    public function failed(?Throwable $e): void
    {
        InterviewSession::query()->whereKey($this->sessionId)->where('status', SessionStatus::Preparing)->update(['status' => SessionStatus::Failed]);
    }
}
