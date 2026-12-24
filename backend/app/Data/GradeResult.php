<?php

namespace App\Data;

use App\Exceptions\InterviewerException;

/** Kết quả chấm đã được kiểm tra; không tin thẳng dữ liệu AI trả về. */
final readonly class GradeResult
{
    /**
     * @param  list<string>  $good
     * @param  list<string>  $missing
     * @param  list<string>  $wrong
     */
    public function __construct(
        public int $score,
        public string $verdict,
        public array $good,
        public array $missing,
        public array $wrong,
        public string $modelAnswer,
        public string $followUp,
    ) {}

    /** @param  array<string, mixed>  $data */
    public static function fromArray(array $data): self
    {
        if (! is_numeric($data['score'] ?? null)) {
            throw new InterviewerException('Kết quả chấm thiếu điểm.');
        }

        return new self(
            score: (int) max(0, min(10, round((float) $data['score']))),
            verdict: self::text($data['verdict'] ?? ''),
            good: self::list($data['good'] ?? []),
            missing: self::list($data['missing'] ?? []),
            wrong: self::list($data['wrong'] ?? []),
            modelAnswer: self::text($data['model_answer'] ?? ''),
            followUp: self::text($data['follow_up'] ?? ''),
        );
    }

    /** @return array<string, mixed> */
    public function feedback(): array
    {
        return [
            'verdict' => $this->verdict,
            'good' => $this->good,
            'missing' => $this->missing,
            'wrong' => $this->wrong,
            'model_answer' => $this->modelAnswer,
        ];
    }

    private static function text(mixed $value): string
    {
        return is_string($value) ? trim($value) : '';
    }

    /** @return list<string> */
    private static function list(mixed $value): array
    {
        $items = is_array($value) ? array_map(self::text(...), $value) : [];

        return array_slice(array_values(array_filter($items)), 0, 8);
    }
}
