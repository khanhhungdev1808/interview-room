<?php

namespace App\Services\Ai;

use App\Contracts\Interviewer;
use App\Data\GradeResult;
use App\Data\SessionOptions;
use App\Data\SessionSummary;
use App\Data\TutorAnswer;
use App\Data\TutorRequest;
use App\Enums\Language;
use App\Enums\Level;
use App\Exceptions\InterviewerException;
use Illuminate\Support\Str;

/**
 * Chấm thô bằng cách đối chiếu từ khoá, để chạy được dự án khi chưa có API key.
 * Cách này không hiểu nghĩa câu trả lời, nên giao diện luôn ghi rõ điểm là ước lượng.
 */
class OfflineInterviewer implements Interviewer
{
    private const MATCH_RATIO = 0.4;

    private const STOP_WORDS = ['của', 'và', 'là', 'các', 'cho', 'khi', 'thì', 'được', 'một', 'không', 'với', 'trong', 'này', 'hoặc', 'theo', 'nên', 'dùng', 'phải', 'ra', 'vào', 'bằng', 'có', 'để', 'ví', 'dụ', 'như', 'mỗi', 'qua', 'từ'];

    public function name(): string
    {
        return 'offline';
    }

    public function isAi(): bool
    {
        return false;
    }

    public function grade(string $question, array $keyPoints, string $answer, Level $level, Language $language): GradeResult
    {
        $said = array_flip($this->words($answer));
        $good = $missing = [];

        foreach ($keyPoints as $point) {
            // "khoá lạc quan (optimistic locking)": nói bằng tiếng Việt hay thuật ngữ gốc đều được tính.
            preg_match_all('/\(([^)]*)\)/u', $point, $terms);
            $wordings = [(string) preg_replace('/\([^)]*\)/u', ' ', $point), ...$terms[1]];
            if (array_filter($wordings, fn (string $wording) => $this->mentions($said, $wording)) !== []) {
                $good[] = $point;
            } else {
                $missing[] = $point;
            }
        }

        return new GradeResult(
            score: (int) round(count($good) / max(1, count($keyPoints)) * 10),
            verdict: 'Có dấu hiệu nhắc tới '.count($good).' trên '.count($keyPoints).' ý cần có.',
            good: $good,
            missing: $missing,
            wrong: [],
            modelAnswer: '',
            followUp: '',
        );
    }

    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level, Language $language): string
    {
        throw new InterviewerException('Cần API key để nhận xét câu hỏi đào sâu.');
    }

    public function questionsFor(string $jobDescription, string $background, SessionOptions $options): array
    {
        throw new InterviewerException('Cần API key để soạn câu hỏi theo tin tuyển dụng.');
    }

    public function summarize(array $answers, Level $level): SessionSummary
    {
        throw new InterviewerException('Cần API key để nhận xét cả buổi.');
    }

    public function explain(TutorRequest $request): TutorAnswer
    {
        throw new InterviewerException('Cần API key để hỏi trợ giảng.');
    }

    /** @param  array<string, int>  $said */
    private function mentions(array $said, string $wording): bool
    {
        $words = $this->words($wording);
        $hits = count(array_filter($words, fn (string $word) => isset($said[$word])));

        return $words !== [] && $hits / count($words) >= self::MATCH_RATIO;
    }

    /** @return list<string> */
    private function words(string $text): array
    {
        $words = preg_split('/[^\p{L}\p{N}]+/u', Str::lower($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_values(array_unique(array_diff($words, self::STOP_WORDS)));
    }
}
