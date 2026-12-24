<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Các bản đã chấm trước khi người dùng sửa và nộp lại.
        Schema::create('answer_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('answer_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('attempt');
            $table->text('content');
            $table->unsignedTinyInteger('score');
            $table->timestamps();

            $table->unique(['answer_id', 'attempt']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('answer_revisions');
    }
};
