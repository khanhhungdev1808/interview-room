<?php

namespace App\Http\Controllers;

use App\Enums\Level;
use App\Enums\Track;
use App\Models\Question;
use Illuminate\Http\JsonResponse;

class CatalogController extends Controller
{
    /** Những gì trang chủ cần để dựng bộ chọn, kèm câu hỏi xem trước. */
    public function __invoke(): JsonResponse
    {
        $questions = Question::query()->orderBy('code')->get(['track', 'topic', 'content'])->groupBy(fn (Question $q) => $q->track->value);

        return response()->json(['data' => [
            'tracks' => collect(Track::cases())->map(fn (Track $t) => [
                'value' => $t->value,
                'label' => $t->label(),
                'questions' => $questions->get($t->value, collect())->map->only('topic', 'content')->values(),
            ]),
            'levels' => collect(Level::cases())->map(fn (Level $l) => ['value' => $l->value, 'label' => $l->label()]),
            'ai_enabled' => config('interview.driver') === 'claude',
        ]]);
    }
}
