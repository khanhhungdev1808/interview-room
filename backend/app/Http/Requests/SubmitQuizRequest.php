<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SubmitQuizRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'answers' => ['required', 'array', 'list', 'max:10'],
            'answers.*' => ['required', 'integer', 'min:0', 'max:9'],
        ];
    }
}
