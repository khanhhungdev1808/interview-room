<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Thêm thuật ngữ gốc tiếng Anh vào các ý chấm của câu hỏi đã nạp từ trước. Ý nào quản trị viên đã sửa thì giữ nguyên. */
return new class extends Migration
{
    private const CORRECTIONS = [
        'vue-03' => [
            'Cách nhau nhiều tầng thì dùng provide/inject hoặc Pinia' => 'Cách nhau nhiều tầng (prop drilling) thì dùng provide/inject hoặc Pinia',
        ],
        'vue-08' => [
            'Đo trước bằng Vue Devtools hoặc tab Performance' => 'Đo trước (profiling) bằng Vue Devtools hoặc tab Performance',
        ],
        'react-01' => [
            'Cần chia sẻ state thì nâng nó lên component cha chung' => 'Cần chia sẻ state thì nâng nó lên component cha chung (lifting state up)',
        ],
        'react-03' => [
            'key giúp React đối chiếu phần tử giữa hai lần render' => 'key giúp React đối chiếu phần tử (reconciliation) giữa hai lần render',
        ],
        'react-05' => [
            'React.memo bỏ qua render nếu props không đổi theo so sánh nông' => 'React.memo bỏ qua render nếu props không đổi theo so sánh nông (shallow comparison)',
        ],
        'sql-03' => [
            'Khoá ngoại tham chiếu sang bảng khác, giữ toàn vẹn tham chiếu' => 'Khoá ngoại tham chiếu sang bảng khác, giữ toàn vẹn tham chiếu (referential integrity)',
        ],
        'sql-04' => [
            'Index nhiều cột theo quy tắc tiền tố trái' => 'Index nhiều cột theo quy tắc tiền tố trái (leftmost prefix)',
        ],
        'sql-05' => [
            'Isolation: giao dịch chạy đồng thời không làm hỏng nhau, chặt tới đâu tuỳ mức cách ly' => 'Isolation: giao dịch chạy đồng thời không làm hỏng nhau, chặt tới đâu tuỳ mức cách ly (isolation level)',
        ],
        'sql-06' => [
            'Giảm trùng lặp và tránh bất thường khi thêm, sửa, xoá' => 'Giảm trùng lặp và tránh bất thường khi thêm, sửa, xoá (anomaly)',
            '1NF: giá trị nguyên tố; 2NF: phụ thuộc toàn bộ khoá; 3NF: không phụ thuộc bắc cầu' => '1NF: giá trị nguyên tố (atomic); 2NF: phụ thuộc toàn bộ khoá; 3NF: không phụ thuộc bắc cầu (transitive dependency)',
            'Phi chuẩn hoá khi đọc nhiều và JOIN tốn kém, hoặc cần lưu lịch sử' => 'Phi chuẩn hoá (denormalization) khi đọc nhiều và JOIN tốn kém, hoặc cần lưu lịch sử',
        ],
        'sql-07' => [
            'Hoặc khoá bi quan bằng SELECT ... FOR UPDATE trong transaction' => 'Hoặc khoá bi quan (pessimistic locking) bằng SELECT ... FOR UPDATE trong transaction',
            'Hoặc khoá lạc quan bằng cột version' => 'Hoặc khoá lạc quan (optimistic locking) bằng cột version',
        ],
        'web-03' => [
            'var có phạm vi hàm, let và const có phạm vi khối' => 'var có phạm vi hàm (function scope), let và const có phạm vi khối (block scope)',
        ],
        'web-08' => [
            'API tạo link và API chuyển hướng' => 'API tạo link và API chuyển hướng (redirect)',
        ],
        'oop-01' => [
            'Đóng gói: giấu dữ liệu bên trong, chỉ cho truy cập qua phương thức' => 'Đóng gói (encapsulation): giấu dữ liệu bên trong, chỉ cho truy cập qua phương thức',
            'Kế thừa: lớp con dùng lại và mở rộng lớp cha' => 'Kế thừa (inheritance): lớp con dùng lại và mở rộng lớp cha',
            'Đa hình: cùng một lời gọi nhưng hành vi khác nhau tuỳ đối tượng' => 'Đa hình (polymorphism): cùng một lời gọi nhưng hành vi khác nhau tuỳ đối tượng',
            'Trừu tượng: chỉ lộ những gì cần dùng, giấu chi tiết cài đặt' => 'Trừu tượng (abstraction): chỉ lộ những gì cần dùng, giấu chi tiết cài đặt',
        ],
        'oop-05' => [
            'ArrayList dùng mảng động, truy cập theo chỉ số O(1)' => 'ArrayList dùng mảng động (dynamic array), truy cập theo chỉ số O(1)',
            'LinkedList dùng các node liên kết đôi, truy cập theo chỉ số O(n)' => 'LinkedList dùng các node liên kết đôi (doubly linked list), truy cập theo chỉ số O(n)',
        ],
        'oop-08' => [
            'Va chạm thì lưu nhiều phần tử trong một bucket và phân biệt bằng equals' => 'Va chạm (collision) thì lưu nhiều phần tử trong một bucket và phân biệt bằng equals',
            'Từ Java 8 bucket quá dài chuyển từ danh sách liên kết sang cây đỏ đen' => 'Từ Java 8 bucket quá dài chuyển từ danh sách liên kết sang cây đỏ đen (red-black tree)',
            'Vượt load factor 0,75 thì tăng gấp đôi và phân bổ lại' => 'Vượt load factor 0,75 thì tăng gấp đôi và phân bổ lại (rehash)',
        ],
        'dsa-01' => [
            'O(log n): tìm kiếm nhị phân' => 'O(log n): tìm kiếm nhị phân (binary search)',
            'Bỏ qua hằng số, thường xét trường hợp xấu nhất' => 'Bỏ qua hằng số, thường xét trường hợp xấu nhất (worst case)',
        ],
        'dsa-03' => [
            'Chú ý điều kiện dừng và cách tính chỉ số giữa để tránh lặp vô hạn hoặc tràn số' => 'Chú ý điều kiện dừng và cách tính chỉ số giữa để tránh lặp vô hạn hoặc tràn số (integer overflow)',
        ],
        'dsa-05' => [
            'Cả hai chia để trị, trung bình O(n log n)' => 'Cả hai chia để trị (divide and conquer), trung bình O(n log n)',
            'Mergesort cần thêm bộ nhớ O(n), quicksort sắp gần như tại chỗ' => 'Mergesort cần thêm bộ nhớ O(n), quicksort sắp gần như tại chỗ (in-place)',
            'Mergesort ổn định, quicksort thông thường không ổn định' => 'Mergesort ổn định (stable sort), quicksort thông thường không ổn định',
        ],
        'dsa-06' => [
            'BFS tìm đường ngắn nhất trên đồ thị không trọng số' => 'BFS tìm đường ngắn nhất trên đồ thị không trọng số (unweighted graph)',
            'DFS hợp để tìm chu trình, sắp xếp topo, duyệt hết khả năng' => 'DFS hợp để tìm chu trình (cycle detection), sắp xếp topo (topological sort), duyệt hết khả năng',
        ],
        'dsa-07' => [
            'Mảng đã sắp xếp thì dùng hai con trỏ, O(1) bộ nhớ' => 'Mảng đã sắp xếp thì dùng hai con trỏ (two pointers), O(1) bộ nhớ',
        ],
        'dsa-08' => [
            'Chia thành bài con chồng lặp và lưu lại kết quả' => 'Chia thành bài con chồng lặp (overlapping subproblems) và lưu lại kết quả',
            'Cần cấu trúc con tối ưu' => 'Cần cấu trúc con tối ưu (optimal substructure)',
            'Xác định trạng thái, công thức chuyển và trường hợp cơ sở' => 'Xác định trạng thái, công thức chuyển và trường hợp cơ sở (base case)',
            'Hai hướng: đệ quy có nhớ (top-down) và lập bảng (bottom-up)' => 'Hai hướng: đệ quy có nhớ (memoization, top-down) và lập bảng (tabulation, bottom-up)',
        ],
        'devops-07' => [
            'Khôi phục dịch vụ trước rồi mới tìm nguyên nhân gốc' => 'Khôi phục dịch vụ trước rồi mới tìm nguyên nhân gốc (root cause)',
        ],
        'devops-08' => [
            'Migration tương thích ngược: thêm trước, xoá sau' => 'Migration tương thích ngược (backward compatible): thêm trước, xoá sau',
            'Xử lý xong request và job đang chạy rồi mới tắt bản cũ' => 'Xử lý xong request và job đang chạy rồi mới tắt bản cũ (graceful shutdown)',
        ],
        'node-02' => [
            'I/O không chặn: không đứng chờ database hay mạng' => 'I/O không chặn (non-blocking I/O): không đứng chờ database hay mạng',
        ],
        'node-08' => [
            'Tách tầng: route, service nghiệp vụ, truy cập dữ liệu' => 'Tách tầng (layered architecture): route, service nghiệp vụ, truy cập dữ liệu',
        ],
        'data-05' => [
            'Dùng được theo tiền tố từ trái sang' => 'Dùng được theo tiền tố từ trái sang (leftmost prefix)',
            'Đặt cột so sánh bằng trước, cột khoảng sau' => 'Đặt cột so sánh bằng (equality) trước, cột khoảng (range) sau',
        ],
        'data-06' => [
            'Elasticsearch có chỉ mục đảo ngược, xếp hạng, chấp nhận gõ sai' => 'Elasticsearch có chỉ mục đảo ngược (inverted index), xếp hạng, chấp nhận gõ sai (fuzzy search)',
            'Database vẫn là nguồn dữ liệu gốc' => 'Database vẫn là nguồn dữ liệu gốc (source of truth)',
        ],
        'data-07' => [
            'Khoá nóng hết hạn khiến nhiều request cùng đổ vào database' => 'Khoá nóng (hot key) hết hạn khiến nhiều request cùng đổ vào database',
            'Cho thời gian hết hạn lệch ngẫu nhiên' => 'Cho thời gian hết hạn lệch ngẫu nhiên (jitter)',
            'Trả tạm bản cũ trong lúc làm mới ở nền' => 'Trả tạm bản cũ trong lúc làm mới ở nền (stale-while-revalidate)',
        ],
        'data-08' => [
            'Nâng cấu hình, thêm bản sao chỉ đọc và lưu ý độ trễ' => 'Nâng cấu hình (vertical scaling), thêm bản sao chỉ đọc (read replica) và lưu ý độ trễ (replication lag)',
            'Phân mảnh dữ liệu là bước cuối vì phức tạp' => 'Phân mảnh dữ liệu (sharding) là bước cuối vì phức tạp',
        ],
        'system-01' => [
            'Lỗi thì thử lại được mà không mất việc' => 'Lỗi thì thử lại được (retry) mà không mất việc',
            'Giúp chịu được lúc lượng việc tăng đột ngột' => 'Giúp chịu được lúc lượng việc tăng đột ngột (traffic spike)',
        ],
        'system-02' => [
            'Nền tảng truyền sự kiện, ghi nối tiếp như nhật ký' => 'Nền tảng truyền sự kiện (event streaming platform), ghi nối tiếp như nhật ký (append-only log)',
        ],
        'system-04' => [
            'RabbitMQ hợp với giao việc cho worker và định tuyến linh hoạt' => 'RabbitMQ hợp với giao việc cho worker và định tuyến linh hoạt (flexible routing)',
            'Kafka giữ sự kiện lại nên đọc lại được' => 'Kafka giữ sự kiện lại nên đọc lại được (replay)',
        ],
        'system-07' => [
            'Nhận ra không có transaction chung giữa hai hệ thống' => 'Nhận ra không có transaction chung giữa hai hệ thống (dual write)',
            'Dùng outbox: ghi sự kiện vào bảng trong cùng transaction với đơn' => 'Dùng outbox (transactional outbox): ghi sự kiện vào bảng trong cùng transaction với đơn',
        ],
        'system-08' => [
            'Thử lại có giới hạn, giãn thời gian, và chỉ với thao tác an toàn' => 'Thử lại có giới hạn, giãn thời gian (exponential backoff), và chỉ với thao tác an toàn',
            'Tách luồng hoặc pool riêng cho lời gọi đó' => 'Tách luồng hoặc pool riêng (bulkhead) cho lời gọi đó',
        ],
        'ai-08' => [
            'Có bộ ví dụ kèm kết quả mong đợi' => 'Có bộ ví dụ kèm kết quả mong đợi (evaluation set)',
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
