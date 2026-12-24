<?php

namespace App\Http\Resources;

use App\Models\SessionQuestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SessionQuestion */
class SessionQuestionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'position' => $this->position,
            'topic' => $this->topic,
            'content' => $this->content,
            'hint' => $this->key_points[0] ?? null,
            // Đáp án chỉ gửi về trình duyệt sau khi câu đã chấm hoặc bỏ qua.
            'key_points' => $this->when((bool) $this->answer?->status->isFinal(), $this->key_points),
            'answer' => $this->answer ? new AnswerResource($this->answer) : null,
        ];
    }
}
