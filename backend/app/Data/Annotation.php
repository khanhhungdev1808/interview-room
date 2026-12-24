<?php

namespace App\Data;

/** Một lời nhận xét gắn vào đúng đoạn chữ trong câu trả lời, như comment trên pull request. */
final readonly class Annotation
{
    private const KINDS = ['good', 'wrong', 'unclear'];

    public function __construct(
        public string $quote,
        public string $kind,
        public string $comment,
        public string $fix,
    ) {}

    /**
     * Chỉ giữ nhận xét trích đúng nguyên văn: AI hay chép lệch, mà trích sai thì
     * giao diện không biết tô chỗ nào.
     *
     * @return list<self>
     */
    public static function listFrom(mixed $value, string $answer): array
    {
        $annotations = [];
        foreach (is_array($value) ? $value : [] as $item) {
            if (! is_array($item)) {
                continue;
            }
            $quote = Clean::text($item['quote'] ?? '');
            $kind = Clean::text($item['kind'] ?? '');
            if ($quote === '' || ! in_array($kind, self::KINDS, true) || ! str_contains($answer, $quote) || isset($annotations[$quote])) {
                continue;
            }
            $annotations[$quote] = new self($quote, $kind, Clean::text($item['comment'] ?? ''), Clean::text($item['fix'] ?? ''));
        }

        return array_slice(array_values($annotations), 0, 8);
    }
}
