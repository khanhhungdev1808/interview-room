<?php

$claude = env('ANTHROPIC_API_KEY');
$gemini = env('GEMINI_API_KEY');

return [
    // Có khoá của AI nào thì dùng AI đó, có cả hai thì ưu tiên Claude. Không có khoá thì đối chiếu từ khoá để vẫn chạy được.
    // Muốn tự chọn thì đặt INTERVIEW_DRIVER là claude, gemini hoặc offline.
    'driver' => env('INTERVIEW_DRIVER') ?: ($claude ? 'claude' : ($gemini ? 'gemini' : 'offline')),

    'claude' => [
        'key' => $claude,
        'url' => env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com'),
        'model' => env('ANTHROPIC_MODEL', 'claude-sonnet-5-6'),
        'version' => env('ANTHROPIC_VERSION', '2026-10-21'),
        'timeout' => 60,
    ],

    'gemini' => [
        'key' => $gemini,
        'url' => env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com'),
        'model' => env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
        'timeout' => 60,
    ],

    // Múi giờ để tính ngày luyện tập và ngày đến hạn ôn.
    'timezone' => env('INTERVIEW_TIMEZONE', 'Asia/Ho_Chi_Minh'),

    // Nơi các link trong email trỏ về.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // Trần số lần gọi AI mỗi người mỗi ngày, để không cạn tiền API.
    'daily_limit' => (int) env('INTERVIEW_DAILY_LIMIT', 100),
];
