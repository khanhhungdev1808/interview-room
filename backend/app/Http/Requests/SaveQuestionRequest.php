<?php

namespace App\Http\Requests;

use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveQuestionRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'track' => ['required', Rule::enum(Track::class)],
            'difficulty' => ['required', 'integer', 'between:1,3'],
            'topic' => ['required', 'string', 'max:80'],
            'content' => ['required', 'string', 'max:1000'],
            'content_en' => ['nullable', 'string', 'max:1000'],
            'key_points' => ['required', 'array', 'min:2', 'max:8'],
            'key_points.*' => ['required', 'string', 'max:300'],
            'is_active' => ['required', 'boolean'],
        ];
    }
}
