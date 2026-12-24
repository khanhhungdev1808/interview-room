<?php

namespace App\Contracts;

use App\Data\AnsweredQuestion;
use App\Data\GeneratedQuestion;
use App\Data\GradeResult;
use App\Data\SessionOptions;
use App\Data\SessionSummary;
use App\Data\TutorAnswer;
use App\Data\TutorRequest;
use App\Enums\Language;
use App\Enums\Level;
use App\Exceptions\InterviewerException;

/** "Người phỏng vấn": phần còn lại của ứng dụng không cần biết phía sau là AI nào. */
interface Interviewer
{
    /** Tên ngắn lưu kèm điểm để biết câu trả lời được chấm bằng cách nào. */
    public function name(): string;

    /** Có soạn câu hỏi, nghe tiếng Anh và nhận xét cả buổi được không, hay chỉ chấm thô. */
    public function isAi(): bool;

    /**
     * @param  list<string>  $keyPoints
     *
     * @throws InterviewerException
     */
    public function grade(string $question, array $keyPoints, string $answer, Level $level, Language $language): GradeResult;

    /** @throws InterviewerException */
    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level, Language $language): string;

    /**
     * @return list<GeneratedQuestion>
     *
     * @throws InterviewerException
     */
    public function questionsFor(string $jobDescription, string $background, SessionOptions $options): array;

    /**
     * @param  list<AnsweredQuestion>  $answers
     *
     * @throws InterviewerException
     */
    public function summarize(array $answers, Level $level): SessionSummary;

    /**
     * Giải thích cho người học chỗ họ chưa hiểu.
     *
     * @throws InterviewerException
     */
    public function explain(TutorRequest $request): TutorAnswer;
}
