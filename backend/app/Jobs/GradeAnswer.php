<?php

namespace App\Jobs;

use App\Contracts\Interviewer;
use App\Enums\AnswerStatus;
use App\Models\Answer;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class GradeAnswer implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [5, 20];

    // Phải nhỏ hơn retry_after của queue (90 giây), nếu không job có thể chạy trùng.
    public int $timeout = 75;

    public function __construct(public readonly int $answerId, public readonly int $attempt) {}

    public function handle(Interviewer $interviewer): void
    {
        $answer = Answer::with('sessionQuestion.session')->find($this->answerId);
        if (! $answer || $answer->attempt !== $this->attempt || $answer->status !== AnswerStatus::Grading) {
            return;
        }

        $question = $answer->sessionQuestion;
        $result = $interviewer->grade($question->content, $question->key_points, (string) $answer->content, $question->session->level, $question->session->language);

        $this->current()->update([
            'status' => AnswerStatus::Graded,
            'score' => $result->score,
            'feedback' => json_encode($result->feedback(), JSON_UNESCAPED_UNICODE),
            'graded_by' => $interviewer->name(),
            'graded_at' => now(),
            'follow_up_question' => $result->followUp ?: null,
        ]);
    }

    public function failed(?Throwable $e): void
    {
        $this->current()->update(['status' => AnswerStatus::Failed]);
    }

    /**
     * Chỉ chạm vào đúng lần nộp mà job này phụ trách.
     *
     * @return Builder<Answer>
     */
    private function current(): Builder
    {
        return Answer::query()->whereKey($this->answerId)->where('attempt', $this->attempt)->where('status', AnswerStatus::Grading);
    }
}
