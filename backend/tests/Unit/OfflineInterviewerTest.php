<?php

namespace Tests\Unit;

use App\Enums\Language;
use App\Enums\Level;
use App\Services\Ai\OfflineInterviewer;
use PHPUnit\Framework\TestCase;

class OfflineInterviewerTest extends TestCase
{
    public function test_it_estimates_a_score_from_key_points(): void
    {
        $points = ['computed cache kết quả', 'method chạy lại mỗi lần render'];
        $grader = new OfflineInterviewer;

        $this->assertSame(10, $grader->grade('?', $points, 'Computed có cache kết quả, còn method chạy lại khi render', Level::Fresher, Language::Vietnamese)->score);
        $this->assertSame(5, $grader->grade('?', $points, 'computed có CACHE kết quả', Level::Fresher, Language::Vietnamese)->score);
        $this->assertSame(0, $grader->grade('?', $points, 'em không biết ạ', Level::Fresher, Language::Vietnamese)->score);
    }

    public function test_the_english_term_in_brackets_counts_as_much_as_the_vietnamese_wording(): void
    {
        $points = ['Hoặc khoá lạc quan (optimistic locking) bằng cột version'];

        foreach (['Em dùng optimistic locking', 'Em dùng khoá lạc quan với cột version'] as $answer) {
            $this->assertSame(10, (new OfflineInterviewer)->grade('?', $points, $answer, Level::Fresher, Language::Vietnamese)->score);
        }
    }
}
