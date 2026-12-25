<?php

namespace App\Services;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;

/**
 * Bài học là nội dung đi cùng mã nguồn: sửa qua Git và review như code,
 * nên đọc thẳng từ file JSON thay vì lưu trong database.
 *
 * @phpstan-type Quiz array{question: string, options: list<string>, answer: int, explanation: string}
 * @phpstan-type Lesson array{slug: string, title: string, short: string, priority: int, track: string, what: string, simple: string, does: string, role: string, say: array{vi: string, en: string}, steps: list<string>, code: ?array{language: string, text: string, notes: list<array{line: int, text: string}>}, terms: list<array{term: string, en?: string, meaning: string, example: string, does?: string, role?: string, near?: list<string>}>, parts?: list<array{title: string, text: string, code?: array{language: string, text: string}}>, caution: string, exercise: string, quiz: list<Quiz>, related: list<string>, before: list<string>, tasks?: list<array{id: string, ...}>, drills?: list<array{id: string, ...}>}
 * @phpstan-type Group array{key: string, label: string, lessons: list<Lesson>}
 */
class LessonLibrary
{
    /** @var list<Group>|null */
    private ?array $groups = null;

    /** @return list<Group> */
    public function groups(): array
    {
        if ($this->groups === null) {
            $files = File::glob(resource_path('lessons/*.json'));
            sort($files);
            $this->groups = array_map($this->read(...), $files);
        }

        return $this->groups;
    }

    /**
     * Hình dạng dữ liệu được LessonTest kiểm tra cho từng bài.
     *
     * @return Group
     */
    private function read(string $file): array
    {
        return json_decode(File::get($file), true, flags: JSON_THROW_ON_ERROR);
    }

    /**
     * Nguyên liệu để giao diện nhận ra thuật ngữ trong chữ và giải thích ngay tại chỗ.
     *
     * @return array<string, mixed>
     */
    public function glossary(): array
    {
        $lessons = array_merge(...array_column($this->groups(), 'lessons'));

        return [
            ...json_decode(File::get(resource_path('glossary.json')), true, flags: JSON_THROW_ON_ERROR),
            'lessons' => array_map(fn (array $l) => Arr::only($l, ['slug', 'title', 'what', 'does', 'role', 'terms']), $lessons),
        ];
    }

    /** @return Lesson|null */
    public function find(string $slug): ?array
    {
        foreach ($this->groups() as $group) {
            foreach ($group['lessons'] as $lesson) {
                if ($lesson['slug'] === $slug) {
                    return $lesson;
                }
            }
        }

        return null;
    }
}
