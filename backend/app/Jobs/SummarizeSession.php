<?php

namespace App\Jobs;

use App\Contracts\Interviewer;
use App\Data\AnsweredQuestion;
use App\Data\Clean;
use App\Enums\SummaryStatus;
use App\Models\InterviewSession;
use Throwable;

class SummarizeSession extends AiJob
{
    public function __construct(public readonly int $sessionId) {}

    public function handle(Interviewer $interviewer): void
    {
        $session = InterviewSession::with('questions.answer')->find($this->sessionId);
        if ($session?->summary_status !== SummaryStatus::Pending) {
            return;
        }

        $answers = [];
        foreach ($session->questions as $question) {
            $feedback = $question->answer->feedback ?? [];
            $answers[] = new AnsweredQuestion(
                $question->topic,
                $question->content,
                (int) $question->answer?->score,
                Clean::list([...($feedback['wrong'] ?? []), ...($feedback['missing'] ?? [])]),
            );
        }

        $session->update([
            'summary' => $interviewer->summarize($answers, $session->level)->toArray(),
            'summary_status' => SummaryStatus::Done,
        ]);
    }

    public function failed(?Throwable $e): void
    {
        InterviewSession::query()->whereKey($this->sessionId)->where('summary_status', SummaryStatus::Pending)
            ->update(['summary_status' => SummaryStatus::Failed]);
    }
}
