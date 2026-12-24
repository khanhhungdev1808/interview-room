<?php

namespace App\Http\Requests;

use App\Contracts\Interviewer;
use App\Data\SessionOptions;
use App\Enums\Language;
use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreSessionRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $fromText = $this->input('source') === SessionSource::JobDescription->value;

        return [
            'source' => ['required', Rule::enum(SessionSource::class)],
            'track' => ['required_if:source,bank', 'nullable', Rule::enum(Track::class)],
            'level' => ['required', Rule::enum(Level::class)],
            'question_count' => ['required', 'integer', Rule::in([3, 5, 8])],
            'language' => ['nullable', Rule::enum(Language::class)],
            'seconds_per_question' => ['nullable', 'integer', Rule::in([60, 120, 180])],
            'job_description' => [Rule::requiredIf($fromText && blank($this->input('candidate_background'))), 'nullable', 'string', 'min:30', 'max:8000'],
            'candidate_background' => ['nullable', 'string', 'min:30', 'max:5000'],
        ];
    }

    /** @return list<callable> */
    public function after(Interviewer $interviewer): array
    {
        return [function (Validator $validator) use ($interviewer) {
            $needsAi = $this->input('source') === SessionSource::JobDescription->value || $this->input('language') === Language::English->value;
            if ($needsAi && ! $interviewer->isAi()) {
                $validator->errors()->add('source', 'Tính năng này cần máy chủ có API key.');
            }
        }];
    }

    public function options(): SessionOptions
    {
        return new SessionOptions(
            Level::from($this->integer('level')),
            $this->integer('question_count'),
            $this->enum('language', Language::class) ?? Language::Vietnamese,
            $this->validated('seconds_per_question') === null ? null : $this->integer('seconds_per_question'),
        );
    }
}
