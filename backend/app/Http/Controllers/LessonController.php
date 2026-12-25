<?php

namespace App\Http\Controllers;

use App\Http\Requests\SubmitQuizRequest;
use App\Models\LessonProgress;
use App\Models\User;
use App\Services\LessonLibrary;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

/** Khách đọc và làm bài kiểm tra được, đăng nhập thì lưu thêm tiến độ. */
class LessonController extends Controller
{
    public function __construct(private readonly LessonLibrary $library) {}

    public function index(Request $request): JsonResponse
    {
        $done = $this->completed($request->user('sanctum'));

        return response()->json(['data' => array_map(fn (array $group) => [
            'key' => $group['key'],
            'label' => $group['label'],
            'lessons' => array_map(fn (array $lesson) => [
                ...Arr::only($lesson, ['slug', 'title', 'short', 'priority', 'track', 'what', 'related']),
                // Kèm tên gốc để gõ "foreign key" cũng tìm ra bài.
                'terms' => array_map(fn (array $t) => trim($t['term'].' '.($t['en'] ?? '')), $lesson['terms']),
                'completed' => in_array($lesson['slug'], $done, true),
            ], $group['lessons']),
        ], $this->library->groups())]);
    }

    public function glossary(): JsonResponse
    {
        return response()->json(['data' => $this->library->glossary()]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $lesson = $this->library->find($slug) ?? abort(404);

        return response()->json(['data' => [
            ...$lesson,
            // Đáp án chỉ trả về sau khi nộp bài.
            'quiz' => array_map(fn (array $q) => Arr::only($q, ['question', 'options']), $lesson['quiz']),
            'related' => $this->titles($lesson['related']),
            'before' => $this->titles($lesson['before']),
            'completed' => in_array($slug, $this->completed($request->user('sanctum')), true),
        ]]);
    }

    public function quiz(SubmitQuizRequest $request, string $slug): JsonResponse
    {
        $lesson = $this->library->find($slug) ?? abort(404);
        $answers = $request->validated('answers');
        if (count($answers) !== count($lesson['quiz'])) {
            throw ValidationException::withMessages(['answers' => 'Hãy trả lời hết các câu.']);
        }

        $results = [];
        foreach ($lesson['quiz'] as $i => $question) {
            $results[] = [
                'correct' => (int) $answers[$i] === $question['answer'],
                'answer' => $question['answer'],
                'explanation' => $question['explanation'],
            ];
        }
        $score = count(array_filter($results, fn (array $r) => $r['correct']));
        $passed = $score === count($results);

        if ($user = $request->user('sanctum')) {
            $this->save($user, $slug, $score, $passed);
        }

        return response()->json(['data' => ['passed' => $passed, 'score' => $score, 'results' => $results]]);
    }

    private function save(User $user, string $slug, int $score, bool $passed): void
    {
        try {
            $progress = $user->lessonProgress()->firstOrCreate(['lesson_slug' => $slug], ['best_score' => 0]);
        } catch (UniqueConstraintViolationException) {
            $progress = $user->lessonProgress()->where('lesson_slug', $slug)->firstOrFail();
        }

        // Làm lại mà sai cũng không mất dấu đã học xong.
        $progress->update([
            'best_score' => max($progress->best_score, $score),
            'completed_at' => $progress->completed_at ?? ($passed ? now() : null),
        ]);
    }

    /**
     * @param  list<string>  $slugs
     * @return list<array{slug: string, title: string}>
     */
    private function titles(array $slugs): array
    {
        return array_map(fn (string $slug) => ['slug' => $slug, 'title' => $this->library->find($slug)['title'] ?? $slug], $slugs);
    }

    /** @return list<string> */
    private function completed(?User $user): array
    {
        return $user === null ? [] : array_values(
            $user->lessonProgress()->whereNotNull('completed_at')->get()->map(fn (LessonProgress $p) => $p->lesson_slug)->all(),
        );
    }
}
