<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\AnswerController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\InterviewSessionController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\SharedSessionController;
use App\Http\Controllers\StatsController;
use App\Http\Controllers\TutorController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [PasswordResetController::class, 'send']);
    Route::post('reset-password', [PasswordResetController::class, 'reset']);
});
Route::get('catalog', CatalogController::class);
// Bảng thuật ngữ nặng mà ít đổi: trình duyệt giữ bản cũ, chỉ hỏi lại xem có gì mới không.
Route::get('glossary', [LessonController::class, 'glossary'])->middleware('cache.headers:private;no_cache;etag');
Route::get('lessons', [LessonController::class, 'index']);
Route::get('lessons/{slug}', [LessonController::class, 'show']);
Route::post('lessons/{slug}/quiz', [LessonController::class, 'quiz'])->middleware('throttle:30,1');
Route::get('shared/{token}', [SharedSessionController::class, 'show'])->middleware('throttle:60,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [AccountController::class, 'show']);
    Route::patch('me', [AccountController::class, 'update']);
    Route::middleware('throttle:auth')->group(function () {
        Route::put('me/password', [AccountController::class, 'password']);
        Route::delete('me', [AccountController::class, 'destroy']);
    });
    Route::post('logout', [AuthController::class, 'logout']);
    Route::put('lessons/{slug}/practice/{practice}', [LessonController::class, 'practice'])->middleware('throttle:60,1');
    Route::get('stats', StatsController::class);

    Route::get('explanations', [TutorController::class, 'index']);
    Route::post('explanations', [TutorController::class, 'store'])->middleware('throttle:ai');
    Route::get('explanations/{explanation}', [TutorController::class, 'show'])->whereNumber('explanation');

    Route::get('sessions', [InterviewSessionController::class, 'index']);
    Route::post('sessions', [InterviewSessionController::class, 'store'])->middleware('throttle:ai-questions');
    Route::get('sessions/{session}', [InterviewSessionController::class, 'show']);
    Route::delete('sessions/{session}', [InterviewSessionController::class, 'destroy']);
    Route::post('sessions/{session}/complete', [InterviewSessionController::class, 'complete']);
    Route::post('sessions/{session}/summary', [InterviewSessionController::class, 'retrySummary'])->middleware('throttle:ai');

    Route::post('sessions/{session}/share', [SharedSessionController::class, 'store']);
    Route::delete('sessions/{session}/share', [SharedSessionController::class, 'destroy']);

    Route::middleware('can:admin')->prefix('admin')->group(function () {
        Route::apiResource('questions', QuestionController::class)->only(['index', 'store', 'update']);
    });

    // scopeBindings: câu hỏi phải thuộc đúng buổi trên URL, sai thì 404.
    Route::prefix('sessions/{session}/questions/{question}')->scopeBindings()->group(function () {
        Route::post('skip', [AnswerController::class, 'skip']);
        Route::middleware('throttle:ai')->group(function () {
            Route::put('answer', [AnswerController::class, 'submit']);
            Route::post('follow-up', [AnswerController::class, 'followUp']);
        });
    });
});
