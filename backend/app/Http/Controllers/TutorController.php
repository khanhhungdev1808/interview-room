<?php

namespace App\Http\Controllers;

use App\Enums\ExplanationStatus;
use App\Http\Requests\AskTutorRequest;
use App\Http\Resources\ExplanationResource;
use App\Jobs\ExplainToLearner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Trợ giảng: người học bấm "Chưa hiểu?" ở đâu thì hỏi ở đó. */
class TutorController extends Controller
{
    /** Các câu đã hỏi trong một bài, cũ trước mới sau. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate(['lesson' => ['nullable', 'string', 'max:60']]);

        return ExplanationResource::collection(
            $request->user()->explanations()->where('lesson', $data['lesson'] ?? null)->latest('id')->limit(20)->get()->reverse()->values(),
        );
    }

    public function store(AskTutorRequest $request): JsonResponse
    {
        $asked = $request->user()->explanations()->create([...$request->validated(), 'status' => ExplanationStatus::Pending]);
        ExplainToLearner::dispatch($asked->id);

        return (new ExplanationResource($asked->refresh()))->response()->setStatusCode(202);
    }

    public function show(Request $request, int $explanation): ExplanationResource
    {
        return new ExplanationResource($request->user()->explanations()->findOrFail($explanation));
    }
}
