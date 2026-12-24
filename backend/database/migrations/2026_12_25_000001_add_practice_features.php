<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false);
        });

        Schema::table('questions', function (Blueprint $table) {
            $table->text('content_en')->nullable();
            $table->boolean('is_active')->default(true);
        });

        Schema::table('interview_sessions', function (Blueprint $table) {
            $table->string('language', 2)->default('vi');
            $table->unsignedSmallInteger('seconds_per_question')->nullable();
            $table->text('candidate_background')->nullable();
            $table->json('summary')->nullable();
            $table->string('summary_status', 20)->nullable();
            $table->string('share_token', 40)->nullable()->unique();
        });

        // Lịch ôn theo hộp Leitner, mỗi người mỗi câu một dòng.
        Schema::create('review_cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('session_question_id')->constrained()->cascadeOnDelete();
            $table->string('question_key', 50);
            $table->unsignedTinyInteger('box');
            $table->date('due_on');
            $table->timestamps();

            $table->unique(['user_id', 'question_key']);
            $table->index(['user_id', 'due_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_cards');
        Schema::table('interview_sessions', function (Blueprint $table) {
            $table->dropUnique(['share_token']);
            $table->dropColumn(['language', 'seconds_per_question', 'candidate_background', 'summary', 'summary_status', 'share_token']);
        });
        Schema::table('questions', fn (Blueprint $table) => $table->dropColumn(['content_en', 'is_active']));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('is_admin'));
    }
};
