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
     * @param  list<Annotation>  $annotations
     * @param  list<string>  $english  Góp ý cách diễn đạt, chỉ có khi phỏng vấn bằng tiếng Anh
     */
    public function __construct(
        public int $score,
        public string $verdict,
        public array $good,
        public array $missing,
        public array $wrong,
        public string $modelAnswer,
        public string $followUp,
        public array $english = [],
        public array $annotations = [],
    ) {}

    /** @param  array<string, mixed>  $data */
    public static function fromArray(array $data, string $answer = ''): self
    {
        if (! is_numeric($data['score'] ?? null)) {
            throw new InterviewerException('Kết quả chấm thiếu điểm.');
        }

        return new self(
            score: (int) max(0, min(10, round((float) $data['score']))),
            verdict: Clean::text($data['verdict'] ?? ''),
            good: Clean::list($data['good'] ?? []),
            missing: Clean::list($data['missing'] ?? []),
            wrong: Clean::list($data['wrong'] ?? []),
            modelAnswer: Clean::text($data['model_answer'] ?? ''),
            followUp: Clean::text($data['follow_up'] ?? ''),
            english: Clean::list($data['english'] ?? []),
            annotations: Annotation::listFrom($data['annotations'] ?? [], $answer),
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
            'english' => $this->english,
            'annotations' => array_map(get_object_vars(...), $this->annotations),
        ];
    }
}
