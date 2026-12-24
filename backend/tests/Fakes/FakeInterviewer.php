<?php

namespace Tests\Fakes;

use App\Contracts\Interviewer;
use App\Data\GeneratedQuestion;
use App\Data\GradeResult;
use App\Data\SessionOptions;
use App\Data\SessionSummary;
use App\Data\TutorAnswer;
use App\Data\TutorRequest;
use App\Enums\Language;
use App\Enums\Level;
use App\Exceptions\InterviewerException;

class FakeInterviewer implements Interviewer
{
    public bool $fails = false;

    public bool $ai = true;

    public int $score = 7;

    public function name(): string
    {
        return 'fake';
    }

    public function isAi(): bool
    {
        return $this->ai;
    }

    public function grade(string $question, array $keyPoints, string $answer, Level $level, Language $language): GradeResult
    {
        $this->maybeFail();

        return new GradeResult($this->score, 'Tạm ổn.', ['Ý đúng'], ['Ý thiếu'], [], 'Câu trả lời mẫu', 'Vì sao?', $language === Language::English ? ['"I am do" → "I do"'] : []);
    }

    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level, Language $language): string
    {
        $this->maybeFail();

        return 'Nhận xét thêm.';
    }

    public function questionsFor(string $jobDescription, string $background, SessionOptions $options): array
    {
        $this->maybeFail();

        return array_map(fn (int $i) => new GeneratedQuestion('API', "Câu {$i}?", ['Ý một', 'Ý hai']), range(1, $options->count));
    }

    public ?TutorRequest $asked = null;

    public function explain(TutorRequest $request): TutorAnswer
    {
        $this->maybeFail();
        $this->asked = $request;

        return new TutorAnswer('Ngắn gọn.', 'Chi tiết.', 'Ví dụ.', ['Hỏi tiếp?']);
    }

    public function summarize(array $answers, Level $level): SessionSummary
    {
        $this->maybeFail();

        return new SessionSummary('Nhận xét '.count($answers).' câu.', ['Nắm cơ bản'], [['topic' => 'API', 'action' => 'Viết lại một API']]);
    }

    private function maybeFail(): void
    {
        if ($this->fails) {
            throw new InterviewerException('Lỗi giả lập');
        }
    }
}
