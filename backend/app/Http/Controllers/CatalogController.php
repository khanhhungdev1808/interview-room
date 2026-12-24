<?php

namespace App\Http\Controllers;

use App\Contracts\Interviewer;
use App\Enums\Level;
use App\Enums\Track;
use App\Models\Question;
use Illuminate\Http\JsonResponse;

class CatalogController extends Controller
{
    /** Những gì trang chủ cần để dựng bộ chọn, kèm câu hỏi xem trước. */
    public function __invoke(Interviewer $interviewer): JsonResponse
    {
        $questions = Question::query()->where('is_active', true)->orderBy('id')
            ->get(['track', 'topic', 'content', 'content_en'])->groupBy(fn (Question $q) => $q->track->value);

        return response()->json(['data' => [
            'tracks' => collect(Track::cases())->map(fn (Track $t) => [
                'value' => $t->value,
                'label' => $t->label(),
                'questions' => $questions->get($t->value, collect())->map->only('topic', 'content', 'content_en')->values(),
            ]),
            'levels' => collect(Level::cases())->map(fn (Level $l) => ['value' => $l->value, 'label' => $l->label()]),
            'ai_enabled' => $interviewer->isAi(),
        ]]);
    }
}
