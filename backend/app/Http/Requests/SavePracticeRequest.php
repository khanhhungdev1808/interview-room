<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SavePracticeRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // Cột TEXT của MySQL chứa 65.535 byte, mỗi ký tự nặng tối đa 4 byte.
            'code' => ['nullable', 'string', 'max:16000'],
            'solved' => ['required', 'boolean'],
        ];
    }
}
