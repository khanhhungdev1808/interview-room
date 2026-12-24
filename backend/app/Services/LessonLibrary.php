<?php

namespace App\Services;

use Illuminate\Support\Facades\File;

/**
 * Bài học là nội dung đi cùng mã nguồn: sửa qua Git và review như code,
 * nên đọc thẳng từ file JSON thay vì lưu trong database.
 *
 * @phpstan-type Quiz array{question: string, options: list<string>, answer: int, explanation: string}
 * @phpstan-type Lesson array{slug: string, title: string, short: string, priority: int, track: string, what: string, does: string, role: string, code: ?array{language: string, text: string}, terms: list<array{term: string, meaning: string}>, caution: string, exercise: string, quiz: list<Quiz>, related: list<string>}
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
