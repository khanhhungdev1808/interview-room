<?php

namespace Tests\Fakes;

use App\Contracts\Interviewer;
use App\Data\GeneratedQuestion;
use App\Data\GradeResult;
use App\Enums\Level;
use App\Exceptions\InterviewerException;

class FakeInterviewer implements Interviewer
{
    public bool $fails = false;

    public int $score = 7;

    public function name(): string
    {
        return 'fake';
    }

    public function grade(string $question, array $keyPoints, string $answer, Level $level): GradeResult
    {
        $this->maybeFail();

        return new GradeResult($this->score, 'Tạm ổn.', ['Ý đúng'], ['Ý thiếu'], [], 'Câu trả lời mẫu', 'Vì sao?');
    }

    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level): string
    {
        $this->maybeFail();

        return 'Nhận xét thêm.';
    }

    public function questionsFor(string $jobDescription, Level $level, int $count): array
    {
        $this->maybeFail();

        return array_map(fn (int $i) => new GeneratedQuestion('API', "Câu {$i}?", ['Ý một', 'Ý hai']), range(1, $count));
    }

    private function maybeFail(): void
    {
        if ($this->fails) {
            throw new InterviewerException('Lỗi giả lập');
        }
    }
}
