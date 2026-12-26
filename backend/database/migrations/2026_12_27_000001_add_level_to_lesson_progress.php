<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lesson_progress', function (Blueprint $table) {
            // Tiến độ đã có là của mức cơ bản.
            $table->string('level', 10)->default('basic')->after('lesson_slug');
        });
        // Tạo khoá mới trước: MySQL không cho bỏ index cuối cùng mà khoá ngoại user_id đang dựa vào.
        Schema::table('lesson_progress', fn (Blueprint $table) => $table->unique(['user_id', 'lesson_slug', 'level']));
        Schema::table('lesson_progress', fn (Blueprint $table) => $table->dropUnique(['user_id', 'lesson_slug']));
    }

    public function down(): void
    {
        DB::table('lesson_progress')->where('level', '!=', 'basic')->delete();
        Schema::table('lesson_progress', fn (Blueprint $table) => $table->unique(['user_id', 'lesson_slug']));
        Schema::table('lesson_progress', fn (Blueprint $table) => $table->dropUnique(['user_id', 'lesson_slug', 'level']));
        Schema::table('lesson_progress', fn (Blueprint $table) => $table->dropColumn('level'));
    }
};
