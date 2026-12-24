<?php

namespace App\Http\Controllers;

use App\Http\Requests\SubmitAnswerRequest;
use App\Http\Resources\SessionQuestionResource;
use App\Models\InterviewSession;
use App\Models\SessionQuestion;
use App\Services\InterviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AnswerController extends Controller
{
    public function __construct(private readonly InterviewService $interviews) {}

    /** 202: đã nhận bài, việc chấm chạy ở queue. */
    public function submit(SubmitAnswerRequest $request, InterviewSession $session, SessionQuestion $question): JsonResponse
    {
        Gate::authorize('access', $session);
        $this->interviews->submit($question, $request->validated('content'), $request->integer('duration_seconds'));

        return $this->detail($question)->response()->setStatusCode(202);
    }

    public function skip(Request $request, InterviewSession $session, SessionQuestion $question): SessionQuestionResource
    {
        Gate::authorize('access', $session);
        $request->validate(['duration_seconds' => ['integer', 'min:0', 'max:7200']]);
        $this->interviews->skip($question, $request->integer('duration_seconds'));

        return $this->detail($question);
    }

    public function followUp(Request $request, InterviewSession $session, SessionQuestion $question): JsonResponse
    {
        Gate::authorize('access', $session);
        $data = $request->validate(['content' => ['required', 'string', 'max:3000']]);
        $this->interviews->submitFollowUp($question, $data['content']);

        return $this->detail($question)->response()->setStatusCode(202);
    }

    private function detail(SessionQuestion $question): SessionQuestionResource
    {
        return new SessionQuestionResource($question->load('answer.revisions'));
    }
}
