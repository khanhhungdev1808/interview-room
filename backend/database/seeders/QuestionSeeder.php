<?php

namespace Database\Seeders;

use App\Models\Question;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class QuestionSeeder extends Seeder
{
    /** Chỉ thêm câu còn thiếu theo code, không ghi đè câu admin đã sửa. */
    public function run(): void
    {
        foreach (File::json(database_path('data/questions.json')) as $question) {
            $saved = Question::firstOrCreate(['code' => $question['code']], $question);
            // Database tạo từ phiên bản trước chưa biết câu nào thuộc bài nào.
            if (! $saved->wasRecentlyCreated && $saved->lesson === null && $question['lesson'] !== null) {
                $saved->update(['lesson' => $question['lesson']]);
            }
        }
    }
}
