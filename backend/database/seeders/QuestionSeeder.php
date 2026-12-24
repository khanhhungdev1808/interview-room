<?php

namespace Database\Seeders;

use App\Models\Question;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class QuestionSeeder extends Seeder
{
    /** Chạy lại nhiều lần vẫn an toàn: câu cũ được cập nhật theo code. */
    public function run(): void
    {
        foreach (File::json(database_path('data/questions.json')) as $question) {
            Question::updateOrCreate(['code' => $question['code']], $question);
        }
    }
}
