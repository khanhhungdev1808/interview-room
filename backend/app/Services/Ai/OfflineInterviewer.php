<?php

namespace App\Services\Ai;

use App\Contracts\Interviewer;
use App\Data\GradeResult;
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

    public function grade(string $question, array $keyPoints, string $answer, Level $level): GradeResult
    {
        $said = array_flip($this->words($answer));
        $good = $missing = [];

        foreach ($keyPoints as $point) {
            $words = $this->words($point);
            $hits = count(array_filter($words, fn (string $word) => isset($said[$word])));
            if ($words !== [] && $hits / count($words) >= self::MATCH_RATIO) {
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

    public function commentFollowUp(string $question, string $followUp, string $answer, Level $level): string
    {
        throw new InterviewerException('Cần API key để nhận xét câu hỏi đào sâu.');
    }

    public function questionsFor(string $jobDescription, Level $level, int $count): array
    {
        throw new InterviewerException('Cần API key để soạn câu hỏi theo tin tuyển dụng.');
    }

    /** @return list<string> */
    private function words(string $text): array
    {
        $words = preg_split('/[^\p{L}\p{N}]+/u', Str::lower($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_values(array_unique(array_diff($words, self::STOP_WORDS)));
    }
}
