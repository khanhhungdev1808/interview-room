<?php

namespace App\Http\Resources;

use App\Models\InterviewSession;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin InterviewSession */
class InterviewSessionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title(),
            'level_label' => $this->level->label(),
            'status' => $this->status,
            'question_count' => $this->question_count,
            'average_score' => $this->average_score,
            'created_at' => $this->created_at,
            'completed_at' => $this->completed_at,
            'questions' => SessionQuestionResource::collection($this->whenLoaded('questions')),
        ];
    }
}
