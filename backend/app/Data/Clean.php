<?php

namespace App\Data;

/** Ép dữ liệu AI trả về đúng kiểu; sai kiểu thì coi như không có. */
final class Clean
{
    public static function text(mixed $value): string
    {
        return is_string($value) ? trim($value) : '';
    }

    /** @return list<string> */
    public static function list(mixed $value, int $max = 8): array
    {
        $items = is_array($value) ? array_map(self::text(...), $value) : [];

        return array_slice(array_values(array_filter($items, fn (string $item) => $item !== '')), 0, $max);
    }
}
