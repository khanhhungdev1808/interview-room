<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('track', 20);
            $table->unsignedTinyInteger('difficulty');
            $table->string('topic', 80);
            $table->text('content');
            $table->json('key_points');
            $table->timestamps();

            $table->index(['track', 'difficulty']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
