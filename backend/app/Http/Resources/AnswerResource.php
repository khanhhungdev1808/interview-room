<?php

namespace App\Http\Resources;

use App\Models\Answer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Answer */
class AnswerResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'content' => $this->content,
            'status' => $this->status,
            // Chỉ chủ buổi mới thấy các bản nháp trước; người xem qua link thì không.
            'revisions' => $this->whenLoaded('revisions', fn () => $this->revisions->map->only('attempt', 'content', 'score')),
            'duration_seconds' => $this->duration_seconds,
            'score' => $this->score,
            'feedback' => $this->feedback,
            'graded_by' => $this->graded_by,
            'follow_up' => $this->follow_up_question ? [
                'question' => $this->follow_up_question,
                'answer' => $this->follow_up_answer,
                'comment' => $this->follow_up_comment,
                'status' => $this->follow_up_status,
            ] : null,
        ];
    }
}
