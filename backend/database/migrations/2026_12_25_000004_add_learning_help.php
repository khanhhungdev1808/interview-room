<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Bài nên học lại khi trả lời câu này chưa tốt.
        Schema::table('questions', function (Blueprint $table) {
            $table->string('lesson', 60)->nullable();
        });
        Schema::table('session_questions', function (Blueprint $table) {
            $table->string('lesson', 60)->nullable();
        });

        // Những gì người học hỏi trợ giảng, giữ lại để xem sau và để hỏi tiếp có ngữ cảnh.
        Schema::create('explanations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('lesson', 60)->nullable();
            $table->text('passage')->nullable();
            $table->string('question', 500);
            $table->string('status', 20);
            $table->json('answer')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'lesson']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('explanations');
        Schema::table('session_questions', function (Blueprint $table) {
            $table->dropColumn('lesson');
        });
        Schema::table('questions', function (Blueprint $table) {
            $table->dropColumn('lesson');
        });
    }
};
