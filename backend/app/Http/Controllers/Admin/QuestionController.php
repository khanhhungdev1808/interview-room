<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Track;
use App\Http\Controllers\Controller;
use App\Http\Requests\SaveQuestionRequest;
use App\Http\Resources\QuestionResource;
use App\Models\Question;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Không có xoá: câu hỏi chỉ được ẩn, để lịch sử của người dùng còn chỗ tham chiếu. */
class QuestionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'track' => ['nullable', Rule::enum(Track::class)],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $questions = Question::query()
            ->when($filters['track'] ?? null, fn ($q, $track) => $q->where('track', $track))
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->whereAny(['content', 'content_en', 'topic'], 'like', '%'.addcslashes($search, '%_\\').'%'))
            ->orderBy('track')->orderBy('difficulty')->orderBy('id')
            ->paginate(20);

        return QuestionResource::collection($questions);
    }

    public function store(SaveQuestionRequest $request): JsonResponse
    {
        $question = Question::create([...$request->validated(), 'code' => 'custom-'.Str::ulid()]);

        return (new QuestionResource($question))->response()->setStatusCode(201);
    }

    public function update(SaveQuestionRequest $request, Question $question): QuestionResource
    {
        $question->update($request->validated());

        return new QuestionResource($question);
    }
}
