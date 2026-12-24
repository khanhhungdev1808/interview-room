<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('interview_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('source', 20);
            $table->string('track', 20)->nullable();
            $table->unsignedTinyInteger('level');
            $table->unsignedTinyInteger('question_count');
            $table->string('status', 20);
            $table->text('job_description')->nullable();
            $table->decimal('average_score', 3, 1)->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status', 'completed_at']);
        });

        // Bản chụp câu hỏi tại thời điểm phỏng vấn: sửa ngân hàng câu hỏi
        // về sau không làm thay đổi lịch sử của người dùng.
        Schema::create('session_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('interview_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedTinyInteger('position');
            $table->string('topic', 80);
            $table->text('content');
            $table->json('key_points');
            $table->timestamps();

            $table->unique(['interview_session_id', 'position']);
        });

        Schema::create('answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_question_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('content')->nullable();
            $table->unsignedSmallInteger('duration_seconds')->default(0);
            $table->string('status', 20);
            // Tăng mỗi lần nộp lại; job chấm cũ thấy lệch số thì tự bỏ qua.
            $table->unsignedInteger('attempt')->default(1);
            $table->unsignedTinyInteger('score')->nullable();
            $table->json('feedback')->nullable();
            $table->string('graded_by', 20)->nullable();
            $table->timestamp('graded_at')->nullable();
            $table->text('follow_up_question')->nullable();
            $table->text('follow_up_answer')->nullable();
            $table->text('follow_up_comment')->nullable();
            $table->string('follow_up_status', 20)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('answers');
        Schema::dropIfExists('session_questions');
        Schema::dropIfExists('interview_sessions');
    }
};
