<?php

namespace Tests;

use App\Contracts\Interviewer;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Tests\Fakes\FakeInterviewer;

abstract class TestCase extends BaseTestCase
{
    protected FakeInterviewer $interviewer;

    protected function setUp(): void
    {
        parent::setUp();
        // Test không bao giờ gọi AI thật.
        $this->interviewer = new FakeInterviewer;
        $this->app->instance(Interviewer::class, $this->interviewer);
        $this->withHeader('Origin', 'http://localhost');
    }
}
