<?php

namespace App\Http\Controllers;

use App\Enums\LessonLevel;
use App\Http\Requests\SavePracticeRequest;
use App\Http\Requests\SubmitQuizRequest;
use App\Models\LessonProgress;
use App\Models\PracticeProgress;
use App\Models\User;
use App\Services\LessonLibrary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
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
                'completed' => in_array('basic', $done[$lesson['slug']] ?? [], true),
                // Những mức nâng cao đã xong.
                'levels' => array_values(array_diff($done[$lesson['slug']] ?? [], ['basic'])),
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
        $done = $this->completed($request->user('sanctum'))[$slug] ?? [];

        return response()->json(['data' => [
            ...$lesson,
            // Đáp án chỉ trả về sau khi nộp bài.
            'quiz' => $this->withoutAnswers($lesson['quiz']),
            'levels' => Arr::map($this->library->levels($slug), fn (array $deep, string $level) => [
                ...$deep,
                'quiz' => $this->withoutAnswers($deep['quiz']),
                'completed' => in_array($level, $done, true),
            ]),
            ...$this->practices($lesson, $request->user('sanctum')),
            'related' => $this->titles($lesson['related']),
            'before' => $this->titles($lesson['before']),
            'completed' => in_array('basic', $done, true),
        ]]);
    }

    public function quiz(SubmitQuizRequest $request, string $slug): JsonResponse
    {
        $lesson = $this->library->find($slug) ?? abort(404);
        $level = $request->enum('level', LessonLevel::class) ?? LessonLevel::Basic;
        $quiz = $level === LessonLevel::Basic ? $lesson['quiz'] : $this->library->levels($slug)[$level->value]['quiz'] ?? abort(404);
        $answers = $request->validated('answers');
        if (count($answers) !== count($quiz)) {
            throw ValidationException::withMessages(['answers' => 'Hãy trả lời hết các câu.']);
        }

        $results = [];
        foreach ($quiz as $i => $question) {
            $results[] = [
                'correct' => (int) $answers[$i] === $question['answer'],
                'answer' => $question['answer'],
                'explanation' => $question['explanation'],
            ];
        }
        $score = count(array_filter($results, fn (array $r) => $r['correct']));
        $passed = $score === count($results);

        if ($user = $request->user('sanctum')) {
            $this->save($user, $slug, $level, $score, $passed);
        }

        return response()->json(['data' => ['passed' => $passed, 'score' => $score, 'results' => $results]]);
    }

    /** Code được chấm ở trình duyệt của người học, ở đây chỉ giữ bài làm để lần sau mở lại. */
    public function practice(SavePracticeRequest $request, string $slug, string $practice): Response
    {
        $lesson = $this->library->find($slug) ?? abort(404);
        abort_unless(in_array($practice, array_column([...($lesson['tasks'] ?? []), ...($lesson['drills'] ?? [])], 'id'), true), 404);

        /** @var User $user */
        $user = $request->user();
        $solved = $user->practiceProgress()->where('lesson_slug', $slug)->where('practice_id', $practice)->value('solved_at');
        $user->practiceProgress()->updateOrCreate(['lesson_slug' => $slug, 'practice_id' => $practice], [
            'code' => $request->validated('code'),
            // Đã giải được rồi thì sửa code cho hỏng cũng không mất dấu.
            'solved_at' => $solved ?? ($request->boolean('solved') ? now() : null),
        ]);

        return response()->noContent();
    }

    /**
     * Kèm code đã viết và dấu đã giải vào từng bài thực hành.
     *
     * @param  array<string, mixed>  $lesson
     * @return array<string, mixed>
     */
    private function practices(array $lesson, ?User $user): array
    {
        $saved = $user?->practiceProgress()->where('lesson_slug', $lesson['slug'])->get()->keyBy('practice_id');

        return array_map(fn (array $list) => array_map(function (array $item) use ($saved) {
            /** @var PracticeProgress|null $mine */
            $mine = $saved?->get($item['id']);

            return [...$item, 'code' => $mine?->code, 'solved' => $mine?->solved_at !== null];
        }, $list), Arr::only($lesson, ['tasks', 'drills']));
    }

    private function save(User $user, string $slug, LessonLevel $level, int $score, bool $passed): void
    {
        $progress = $user->lessonProgress()->firstOrCreate(['lesson_slug' => $slug, 'level' => $level], ['best_score' => 0]);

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

    /**
     * Các mức đã xong của từng bài.
     *
     * @return array<string, list<string>>
     */
    private function completed(?User $user): array
    {
        $done = [];
        foreach ($user?->lessonProgress()->whereNotNull('completed_at')->get() ?? [] as $progress) {
            /** @var LessonProgress $progress */
            $done[$progress->lesson_slug][] = $progress->level->value;
        }

        return $done;
    }

    /**
     * @param  list<array{question: string, options: list<string>, answer: int, explanation: string}>  $quiz
     * @return list<array{question: string, options: list<string>}>
     */
    private function withoutAnswers(array $quiz): array
    {
        return array_map(fn (array $q) => ['question' => $q['question'], 'options' => $q['options']], $quiz);
    }
}
