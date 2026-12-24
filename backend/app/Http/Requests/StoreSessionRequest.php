<?php

namespace App\Http\Requests;

use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSessionRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'source' => ['required', Rule::enum(SessionSource::class)],
            'track' => ['required_if:source,bank', 'nullable', Rule::enum(Track::class)],
            'level' => ['required', Rule::enum(Level::class)],
            'question_count' => ['required', 'integer', Rule::in([3, 5, 8])],
            'job_description' => ['required_if:source,job_description', 'nullable', 'string', 'min:30', 'max:8000'],
        ];
    }
}
