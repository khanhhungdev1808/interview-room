<?php

use App\Http\Controllers\AnswerController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\InterviewSessionController;
use App\Http\Controllers\StatsController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});
Route::get('catalog', CatalogController::class);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('stats', StatsController::class);

    Route::get('sessions', [InterviewSessionController::class, 'index']);
    Route::post('sessions', [InterviewSessionController::class, 'store'])->middleware('throttle:ai-questions');
    Route::get('sessions/{session}', [InterviewSessionController::class, 'show']);
    Route::delete('sessions/{session}', [InterviewSessionController::class, 'destroy']);
    Route::post('sessions/{session}/complete', [InterviewSessionController::class, 'complete']);

    // scopeBindings: câu hỏi phải thuộc đúng buổi trên URL, sai thì 404.
    Route::prefix('sessions/{session}/questions/{question}')->scopeBindings()->group(function () {
        Route::post('skip', [AnswerController::class, 'skip']);
        Route::middleware('throttle:ai')->group(function () {
            Route::put('answer', [AnswerController::class, 'submit']);
            Route::post('follow-up', [AnswerController::class, 'followUp']);
        });
    });
});
