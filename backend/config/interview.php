<?php

$key = env('ANTHROPIC_API_KEY');

return [
    // Có API key thì chấm bằng Claude, không có thì đối chiếu từ khoá để vẫn chạy được.
    'driver' => env('INTERVIEW_DRIVER', $key ? 'claude' : 'offline'),

    'claude' => [
        'key' => $key,
        'url' => env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com'),
        'model' => env('ANTHROPIC_MODEL', 'claude-sonnet-5-6'),
        'version' => env('ANTHROPIC_VERSION', '2026-10-21'),
        'timeout' => 60,
    ],

    // Múi giờ để tính ngày luyện tập và ngày đến hạn ôn.
    'timezone' => env('INTERVIEW_TIMEZONE', 'Asia/Ho_Chi_Minh'),

    // Nơi các link trong email trỏ về.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // Trần số lần gọi AI mỗi người mỗi ngày, để không cạn tiền API.
    'daily_limit' => (int) env('INTERVIEW_DAILY_LIMIT', 100),
];
