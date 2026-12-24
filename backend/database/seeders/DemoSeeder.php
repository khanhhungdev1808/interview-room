<?php

namespace Database\Seeders;

use App\Enums\AnswerStatus;
use App\Enums\Level;
use App\Enums\SessionSource;
use App\Enums\SessionStatus;
use App\Enums\Track;
use App\Models\Question;
use App\Models\User;
use App\Services\ReviewScheduler;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Tài khoản dùng thử có sẵn dữ liệu mẫu để xem trang tiến bộ.
 * Chạy riêng: php artisan db:seed --class=DemoSeeder
 */
class DemoSeeder extends Seeder
{
    public function run(ReviewScheduler $reviews): void
    {
        $this->call(QuestionSeeder::class);
        User::where('email', 'demo@example.com')->delete();
        $user = User::create(['name' => 'Tài khoản mẫu', 'email' => 'demo@example.com', 'password' => 'demo-12345']);

        // [số ngày trước, mảng, điểm từng câu]
        $plan = [
            [58, Track::Web, [3, 4, 2]], [51, Track::Laravel, [4, 5, 3]], [44, Track::Sql, [2, 5, 4]], [37, Track::Vue, [6, 5, 4]],
            [30, Track::Laravel, [6, 7, 4]], [23, Track::Oop, [5, 7, 6]], [16, Track::Sql, [6, 4, 7]], [9, Track::Web, [7, 6, 8]],
            [3, Track::Vue, [8, 7, 9]], [2, Track::Laravel, [8, 9, 6]], [1, Track::Devops, [7, 8, 5]], [0, Track::Sql, [8, 5, 9]],
        ];

        foreach ($plan as [$daysAgo, $track, $scores]) {
            $at = now()->subDays($daysAgo);
            Carbon::setTestNow($at);
            $session = $user->interviewSessions()->create([
                'source' => SessionSource::Bank, 'track' => $track, 'level' => Level::Fresher,
                'question_count' => count($scores), 'status' => SessionStatus::Completed,
                'average_score' => round(array_sum($scores) / count($scores), 1), 'completed_at' => $at,
            ]);
            $questions = Question::where('track', $track)->orderBy('id')->offset($daysAgo % 3)->limit(count($scores))->get();
            foreach ($questions as $i => $question) {
                $said = max(1, (int) round(count($question->key_points) * $scores[$i] / 10));
                $session->questions()->create([
                    'question_id' => $question->id, 'position' => $i + 1,
                    ...$question->only('topic', 'content', 'key_points'),
                ])->answer()->create([
                    'content' => implode('. ', array_slice($question->key_points, 0, $said)).'.',
                    'duration_seconds' => 60 + $scores[$i] * 9,
                    'status' => AnswerStatus::Graded, 'score' => $scores[$i], 'graded_by' => 'demo', 'graded_at' => $at,
                    'feedback' => [
                        'verdict' => $scores[$i] >= 8 ? 'Đủ ý và rõ ràng.' : 'Đúng hướng nhưng còn thiếu ý.',
                        'good' => array_slice($question->key_points, 0, $said), 'missing' => array_slice($question->key_points, $said),
                        'wrong' => [], 'model_answer' => '', 'english' => [],
                    ],
                ]);
            }
            $reviews->record($session);
            Carbon::setTestNow();
        }
    }
}
