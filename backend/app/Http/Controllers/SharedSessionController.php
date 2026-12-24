<?php

namespace App\Http\Controllers;

use App\Http\Resources\InterviewSessionResource;
use App\Models\InterviewSession;
use App\Services\InterviewService;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class SharedSessionController extends Controller
{
    /** Ai có link đều xem được. Không kèm tên, email, tin tuyển dụng hay các bản trả lời trước của chủ buổi. */
    public function show(string $token): InterviewSessionResource
    {
        return new InterviewSessionResource(
            InterviewSession::query()->where('share_token', $token)->with('questions.answer')->firstOrFail(),
        );
    }

    public function store(InterviewSession $session, InterviewService $interviews): InterviewSessionResource
    {
        Gate::authorize('access', $session);

        return new InterviewSessionResource($interviews->share($session)->load('questions.answer.revisions'));
    }

    public function destroy(InterviewSession $session): Response
    {
        Gate::authorize('access', $session);
        $session->update(['share_token' => null]);

        return response()->noContent();
    }
}
