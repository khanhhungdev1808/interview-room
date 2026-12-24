<?php

namespace App\Http\Resources;

use App\Models\Explanation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Explanation */
class ExplanationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return $this->resource->only('id', 'lesson', 'passage', 'question', 'status', 'answer');
    }
}
