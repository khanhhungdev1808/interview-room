<?php

namespace Database\Factories;

use App\Enums\Track;
use App\Models\Question;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Question> */
class QuestionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->bothify('test-#####'),
            'track' => Track::Vue,
            'difficulty' => fake()->numberBetween(1, 3),
            'topic' => 'Reactivity',
            'content' => fake()->unique()->sentence(),
            'key_points' => ['ref cần value', 'reactive nhận object'],
        ];
    }
}
