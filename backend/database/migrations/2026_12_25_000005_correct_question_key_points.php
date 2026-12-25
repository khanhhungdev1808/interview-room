<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Sửa vài ý chấm chưa chính xác trong câu hỏi đã nạp từ trước. Ý nào quản trị viên đã sửa thì giữ nguyên. */
return new class extends Migration
{
    private const CORRECTIONS = [
        'laravel-01' => [
            'Đi qua middleware' => 'Đi qua middleware chung',
            'Router khớp route và gọi controller' => 'Router khớp route, chạy middleware của route rồi gọi controller',
        ],
        'sql-05' => ['Isolation: giao dịch chạy đồng thời không làm hỏng nhau' => 'Isolation: giao dịch chạy đồng thời không làm hỏng nhau, chặt tới đâu tuỳ mức cách ly'],
        'spring-08' => ['Payload chỉ được mã hoá Base64URL, không bí mật' => 'Payload chỉ viết ở dạng Base64URL, ai cũng đọc được'],
        'devops-08' => ['Health check trước khi nhận traffic' => 'Health check (readiness probe) trước khi nhận traffic'],
    ];

    public function up(): void
    {
        foreach (self::CORRECTIONS as $code => $corrections) {
            $points = DB::table('questions')->where('code', $code)->value('key_points');
            if (! is_string($points)) {
                continue;
            }
            $fixed = array_map(fn (string $point) => $corrections[$point] ?? $point, json_decode($points, true));
            DB::table('questions')->where('code', $code)->update(['key_points' => json_encode($fixed, JSON_UNESCAPED_UNICODE)]);
        }
    }
};
