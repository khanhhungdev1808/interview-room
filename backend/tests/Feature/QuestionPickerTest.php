<?php

namespace Tests\Feature;

use App\Enums\Level;
use App\Enums\Track;
use App\Models\Question;
use App\Models\User;
use App\Services\QuestionPicker;
use Database\Seeders\QuestionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuestionPickerTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_prefers_questions_matching_the_level(): void
    {
        foreach ([1, 1, 1, 3, 3, 3] as $difficulty) {
            Question::factory()->create(['difficulty' => $difficulty]);
        }
        $picker = app(QuestionPicker::class);
        $user = User::factory()->create();

        $this->assertSame([1, 1, 1], $picker->pick($user, Track::Vue, Level::Intern, 3)->pluck('difficulty')->all());
        $this->assertSame([3, 3, 3], $picker->pick($user, Track::Vue, Level::Junior, 3)->pluck('difficulty')->all());
    }

    public function test_seeder_is_repeatable_and_every_track_has_enough_questions(): void
    {
        $this->seed(QuestionSeeder::class);
        $count = Question::count();
        $this->seed(QuestionSeeder::class);

        $this->assertSame($count, Question::count());
        foreach (Track::cases() as $track) {
            $this->assertGreaterThanOrEqual(8, Question::where('track', $track)->count());
        }
    }
}
