<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Các câu hỏi về Git chuyển sang mảng riêng và trỏ tới bài học mới. */
    private const LESSONS = [
        'dsa-02' => 'stack-queue', 'dsa-03' => 'binary-search', 'dsa-04' => 'hash-table', 'dsa-05' => 'sorting', 'dsa-06' => 'graph', 'dsa-07' => 'hash-table', 'dsa-08' => 'dynamic-programming',
        'web-07' => 'git-branch', 'devops-01' => 'pull-request', 'devops-02' => 'git-conflict',
    ];

    public function up(): void
    {
        // Bài viết code và bài gõ lệnh Git. Chấm ở trình duyệt, máy chủ chỉ giữ bài làm.
        Schema::create('practice_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('lesson_slug', 60);
            $table->string('practice_id', 60);
            $table->text('code')->nullable();
            $table->timestamp('solved_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'lesson_slug', 'practice_id']);
        });

        foreach (self::LESSONS as $code => $lesson) {
            DB::table('questions')->where('code', $code)->whereIn('lesson', ['data-structures', 'git'])->update(['lesson' => $lesson]);
        }
        DB::table('questions')->whereIn('code', ['web-07', 'devops-01', 'devops-02'])->whereIn('track', ['web', 'devops'])->update(['track' => 'git']);
    }

    public function down(): void
    {
        Schema::dropIfExists('practice_progress');
    }
};
