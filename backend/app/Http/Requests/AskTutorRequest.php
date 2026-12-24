<?php

namespace App\Http\Requests;

use App\Contracts\Interviewer;
use App\Services\LessonLibrary;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class AskTutorRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(LessonLibrary $library): array
    {
        return [
            'lesson' => ['nullable', 'string', function (string $attribute, mixed $value, Closure $fail) use ($library) {
                if (! is_string($value) || $library->find($value) === null) {
                    $fail('Không có bài này.');
                }
            }],
            'passage' => ['nullable', 'string', 'max:2000'],
            'question' => ['required', 'string', 'max:500'],
        ];
    }

    /** @return list<callable> */
    public function after(Interviewer $interviewer): array
    {
        return [function (Validator $validator) use ($interviewer) {
            if (! $interviewer->isAi()) {
                $validator->errors()->add('question', 'Máy chủ chưa có API key nên chưa hỏi AI được.');
            }
        }];
    }
}
