<?php

namespace App\Http\Controllers;

use App\Enums\SessionSource;
use App\Enums\Track;
use App\Http\Requests\StoreSessionRequest;
use App\Http\Resources\InterviewSessionResource;
use App\Models\InterviewSession;
use App\Services\InterviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class InterviewSessionController extends Controller
{
    public function __construct(private readonly InterviewService $interviews) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return InterviewSessionResource::collection($request->user()->interviewSessions()->latest('id')->paginate(10));
    }

    public function store(StoreSessionRequest $request): JsonResponse
    {
        $user = $request->user();
        $options = $request->options();

        $session = match (SessionSource::from($request->validated('source'))) {
            SessionSource::Bank => $this->interviews->startFromBank($user, Track::from($request->validated('track')), $options),
            SessionSource::Weak => $this->interviews->startFromWeak($user, $options),
            SessionSource::Review => $this->interviews->startFromReview($user, $options),
            SessionSource::JobDescription => $this->interviews->startFromJobDescription(
                $user, $request->validated('job_description'), $request->validated('candidate_background'), $options,
            ),
        };

        return $this->detail($session)->response()->setStatusCode(201);
    }

    public function show(InterviewSession $session): InterviewSessionResource
    {
        Gate::authorize('access', $session);

        return $this->detail($session);
    }

    public function complete(InterviewSession $session): InterviewSessionResource
    {
        Gate::authorize('access', $session);

        return $this->detail($this->interviews->complete($session));
    }

    /** Nhận xét cả buổi từng bị lỗi thì cho làm lại. */
    public function retrySummary(InterviewSession $session): JsonResponse
    {
        Gate::authorize('access', $session);

        return $this->detail($this->interviews->retrySummary($session))->response()->setStatusCode(202);
    }

    public function destroy(InterviewSession $session): Response
    {
        Gate::authorize('access', $session);
        $this->interviews->delete($session);

        return response()->noContent();
    }

    private function detail(InterviewSession $session): InterviewSessionResource
    {
        return new InterviewSessionResource($session->load('questions.answer.revisions'));
    }
}
