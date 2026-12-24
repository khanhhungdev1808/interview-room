<?php

namespace App\Contracts;

use App\Data\GeneratedQuestion;
use App\Data\GradeResult;
use App\Enums\Level;
use App\Exceptions\InterviewerException;

/** "Người phỏng vấn": phần còn lại của ứng dụng không cần biết phía sau là AI nào. */
interface Interviewer
{
    /** Tên ngắn lưu kèm điểm để biết câu trả lời được chấm bằng cách nào. */
    public function name(): string;

    /**
     * @param  list<string>  $keyPoints
     *
     * @throws InterviewerException
     */
    public function grade(string $question, array $keyPoints, string $answer, Level $level): GradeResult;

    /** @throws InterviewerException */
    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level): string;

    /**
     * @return list<GeneratedQuestion>
     *
     * @throws InterviewerException
     */
    public function questionsFor(string $jobDescription, Level $level, int $count): array;
}
