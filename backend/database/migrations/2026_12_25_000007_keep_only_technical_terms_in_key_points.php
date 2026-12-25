<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Bỏ bớt chú thích tiếng Anh ở những từ phổ thông, chỉ giữ thuật ngữ chuyên ngành. Ý nào quản trị viên đã sửa thì giữ nguyên. */
return new class extends Migration
{
    private const CORRECTIONS = [
        'vue-08' => [
            'Đo trước (profiling) bằng Vue Devtools hoặc tab Performance' => 'Đo trước bằng Vue Devtools hoặc tab Performance',
        ],
        'react-05' => [
            'React.memo bỏ qua render nếu props không đổi theo so sánh nông (shallow comparison)' => 'React.memo bỏ qua render nếu props không đổi theo so sánh nông',
        ],
        'sql-06' => [
            'Giảm trùng lặp và tránh bất thường khi thêm, sửa, xoá (anomaly)' => 'Giảm trùng lặp và tránh bất thường khi thêm, sửa, xoá',
        ],
        'web-08' => [
            'API tạo link và API chuyển hướng (redirect)' => 'API tạo link và API chuyển hướng',
        ],
        'oop-05' => [
            'ArrayList dùng mảng động (dynamic array), truy cập theo chỉ số O(1)' => 'ArrayList dùng mảng động, truy cập theo chỉ số O(1)',
            'LinkedList dùng các node liên kết đôi (doubly linked list), truy cập theo chỉ số O(n)' => 'LinkedList dùng các node liên kết đôi, truy cập theo chỉ số O(n)',
        ],
        'dsa-01' => [
            'O(log n): tìm kiếm nhị phân (binary search)' => 'O(log n): tìm kiếm nhị phân',
            'Bỏ qua hằng số, thường xét trường hợp xấu nhất (worst case)' => 'Bỏ qua hằng số, thường xét trường hợp xấu nhất',
        ],
        'dsa-03' => [
            'Chú ý điều kiện dừng và cách tính chỉ số giữa để tránh lặp vô hạn hoặc tràn số (integer overflow)' => 'Chú ý điều kiện dừng và cách tính chỉ số giữa để tránh lặp vô hạn hoặc tràn số',
        ],
        'dsa-06' => [
            'BFS tìm đường ngắn nhất trên đồ thị không trọng số (unweighted graph)' => 'BFS tìm đường ngắn nhất trên đồ thị không trọng số',
            'DFS hợp để tìm chu trình (cycle detection), sắp xếp topo (topological sort), duyệt hết khả năng' => 'DFS hợp để tìm chu trình, sắp xếp topo, duyệt hết khả năng',
        ],
        'dsa-08' => [
            'Xác định trạng thái, công thức chuyển và trường hợp cơ sở (base case)' => 'Xác định trạng thái, công thức chuyển và trường hợp cơ sở',
        ],
        'devops-07' => [
            'Khôi phục dịch vụ trước rồi mới tìm nguyên nhân gốc (root cause)' => 'Khôi phục dịch vụ trước rồi mới tìm nguyên nhân gốc',
        ],
        'node-08' => [
            'Tách tầng (layered architecture): route, service nghiệp vụ, truy cập dữ liệu' => 'Tách tầng: route, service nghiệp vụ, truy cập dữ liệu',
        ],
        'data-05' => [
            'Đặt cột so sánh bằng (equality) trước, cột khoảng (range) sau' => 'Đặt cột so sánh bằng trước, cột khoảng sau',
        ],
        'system-01' => [
            'Lỗi thì thử lại được (retry) mà không mất việc' => 'Lỗi thì thử lại được mà không mất việc',
            'Giúp chịu được lúc lượng việc tăng đột ngột (traffic spike)' => 'Giúp chịu được lúc lượng việc tăng đột ngột',
        ],
        'system-04' => [
            'RabbitMQ hợp với giao việc cho worker và định tuyến linh hoạt (flexible routing)' => 'RabbitMQ hợp với giao việc cho worker và định tuyến linh hoạt',
            'Kafka giữ sự kiện lại nên đọc lại được (replay)' => 'Kafka giữ sự kiện lại nên đọc lại được',
        ],
        'system-07' => [
            'Nhận ra không có transaction chung giữa hai hệ thống (dual write)' => 'Nhận ra không có transaction chung giữa hai hệ thống',
        ],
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
