<?php

namespace App\Http\Requests;

use App\Enums\LessonLevel;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubmitQuizRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'level' => ['sometimes', Rule::enum(LessonLevel::class)],
            'answers' => ['required', 'array', 'list', 'max:10'],
            'answers.*' => ['required', 'integer', 'min:0', 'max:9'],
        ];
    }
}
