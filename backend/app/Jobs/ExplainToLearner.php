<?php

namespace App\Jobs;

use App\Contracts\Interviewer;
use App\Data\TutorRequest;
use App\Enums\ExplanationStatus;
use App\Models\Explanation;
use App\Services\LessonLibrary;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class ExplainToLearner implements ShouldQueue
{
    use Queueable;

    // Người học đang ngồi chờ nên chỉ thử lại một lần, không chờ lâu như chấm bài.
    public int $tries = 2;

    public int $backoff = 3;

    public int $timeout = 75;

    public function __construct(public readonly int $explanationId) {}

    public function handle(Interviewer $interviewer, LessonLibrary $library): void
    {
        $asked = Explanation::find($this->explanationId);
        if ($asked?->status !== ExplanationStatus::Pending) {
            return;
        }

        $recent = Explanation::query()
            ->where('user_id', $asked->user_id)->where('lesson', $asked->lesson)
            ->where('status', ExplanationStatus::Done)->where('id', '<', $asked->id)
            ->latest('id')->limit(3)->get();
        $history = [];
        foreach ($recent->reverse() as $earlier) {
            $history[] = ['question' => $earlier->question, 'answer' => (string) ($earlier->answer['short'] ?? '')];
        }

        $answer = $interviewer->explain(new TutorRequest(
            $asked->question,
            (string) $asked->passage,
            $asked->lesson ? $library->find($asked->lesson) : null,
            $history,
        ));
        $asked->update(['status' => ExplanationStatus::Done, 'answer' => $answer->toArray()]);
    }

    public function failed(?Throwable $e): void
    {
        Explanation::query()->whereKey($this->explanationId)->where('status', ExplanationStatus::Pending)
            ->update(['status' => ExplanationStatus::Failed]);
    }
}
