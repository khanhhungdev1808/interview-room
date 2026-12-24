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
            Question::firstOrCreate(['code' => $question['code']], $question);
        }
    }
}
