# Rà soát DevMetro

Nhánh `overnight/review`, tách từ `main` tại commit `34a52a8`. Số dòng trong bảng là theo commit đó.

## Trạng thái ban đầu

| Kiểm tra | Kết quả |
|---|---|
| Pint, Larastan mức 7 | Sạch |
| PHPUnit | 76 test đạt |
| ESLint, vue-tsc | Sạch |
| Vitest | 71 test đạt |
| Build frontend | Đạt |
| Playwright (chạy cả hệ thống) | 12 test đạt |
| `composer audit`, `npm audit --omit=dev` | Không có lỗ hổng |
| Secret trong code và trong lịch sử Git | Không thấy |

## Vấn đề tìm được

Lỗi mức Cao và Vừa đều đã được tái hiện hoặc đo. Riêng V9 và V12 thấy ngay trong cấu hình nên không cần tái hiện.

### Nghiêm trọng (mất an toàn, sập hệ thống)

Không tìm thấy.

### Cao (người dùng mất dữ liệu hoặc web không dùng được)

| Mã | Vấn đề | Chỗ | Trạng thái |
|---|---|---|---|
| C1 | Bấm "Sửa và nộp lại" rồi thì không có nút quay lại. Nút duy nhất trông như thoát là "Bỏ qua" lại ghi đè bài đã chấm thành 0 điểm. Hết giờ khi ô đang trống cũng vậy. | `frontend/src/views/SessionView.vue:111`, `frontend/src/components/AnswerForm.vue:49` | Đã sửa |
| C2 | Xoá một buổi làm mất luôn lịch ôn của các câu trong buổi đó, kể cả khi câu ấy còn ở buổi khác. Đo thật: 2 buổi cùng 3 câu, xoá buổi sau thì số thẻ ôn từ 3 về 0. | `backend/app/Http/Controllers/InterviewSessionController.php:60`, khoá ngoại ở `backend/database/migrations/2026_12_25_000001_add_practice_features.php:33` | Đã sửa |
| C3 | Build lại backend mà container `app` đổi địa chỉ thì cả web báo 502 cho tới khi khởi động lại container `web`. Nginx chỉ hỏi địa chỉ một lần lúc khởi động. Đã tái hiện trên CI bằng cách chiếm địa chỉ cũ. | `frontend/nginx.conf:19` | Đã sửa |

### Vừa

| Mã | Loại | Vấn đề | Chỗ | Trạng thái |
|---|---|---|---|---|
| V1 | Bug | Lưu code dài có nhiều ký tự 4 byte thì MySQL báo lỗi 500, vì luật cho 20.000 ký tự nhưng cột TEXT chỉ chứa 65.535 byte. | `backend/app/Http/Requests/SavePracticeRequest.php:13` | Đã sửa |
| V2 | Bug | Chưa bật AI mà vẫn bị trừ lượt AI trong ngày, hết 100 lượt là không nộp bài được nữa. | `backend/app/Providers/AppServiceProvider.php:66` | Đã sửa |
| V3 | Bug | Nhận xét cả buổi mà lỗi (ví dụ Gemini hết lượt) thì hỏng vĩnh viễn, không có cách thử lại. | `backend/app/Services/InterviewService.php:120`, `frontend/src/components/SessionResult.vue:46` | Đã sửa |
| V4 | UX | AI soạn câu hỏi lỗi thì tin tuyển dụng vừa dán đã bị xoá, phải đi tìm và dán lại. | `frontend/src/views/PracticeView.vue:51` | Đã sửa |
| V5 | UX | Lỗi của khung "tin tuyển dụng và dự án" hiện ở khung phía trên, người dùng không thấy. | `frontend/src/views/PracticeView.vue:88` | Đã sửa |
| V6 | UX | Mọi lỗi 429 đều báo "đã hết lượt chấm hôm nay", kể cả khi đăng nhập sai nhiều lần. | `frontend/src/api.ts:55` | Đã sửa |
| V7 | UX | Code đang viết mất hết nếu rời trang trước khi bấm Chạy. Khách thì luôn mất. | `frontend/src/components/CodePractice.vue:22` | Đã sửa |
| V8 | Riêng tư | Phiên của người A hết hạn, người B đăng nhập trên cùng máy thì thấy tin tuyển dụng và phần giới thiệu dự án của A. | `frontend/src/stores/auth.ts:38` | Đã sửa |
| V9 | Bảo mật | Hộp thư giả mở cho cả mạng LAN, ai cùng mạng cũng đọc được link đặt lại mật khẩu. | `compose.yaml:75` | Đã sửa |
| V10 | Hiệu năng | Trang Tiến bộ và lúc tạo buổi nạp toàn bộ bài làm kèm nhận xét vào RAM. Với 300 buổi: thêm 24 MB, 117 đến 144 ms, và tăng đều theo số buổi. Sau khi sửa còn 10 MB, 83 đến 92 ms. | `backend/app/Services/AttemptHistory.php:25` | Đã sửa |
| V11 | Hiệu năng | Bảng thuật ngữ (242 KB, nén còn 59 KB) bị tải lại nguyên vẹn mỗi lần mở web. | `backend/routes/api.php:23` | Đã sửa |
| V12 | UX | Queue nghỉ 3 giây giữa hai lần xem có việc, nên bài chấm và trợ giảng có thể chậm thêm tới 3 giây. | `compose.yaml:68` | Đã sửa |
| V13 | Bug | Email có dấu `+` (ví dụ `ten+cv@gmail.com`) không đặt lại được mật khẩu, vì link bị giải mã hai lần làm dấu `+` thành dấu cách. Tìm ra khi viết test cho luồng này. | `frontend/src/views/ResetPasswordView.vue:10` | Đã sửa |
| V14 | Bug | Web vừa được cập nhật thì trang đang mở từ trước bấm menu không có gì xảy ra, vì file cũ không còn. | `frontend/src/router.ts:18` | Đã sửa |
| V15 | Bug | Máy chủ tạm mất kết nối thì người đã đăng nhập bị đẩy về trang đăng nhập. | `frontend/src/router.ts:39`, `frontend/src/stores/auth.ts:16` | Đã sửa |

### Nhẹ

| Mã | Loại | Vấn đề | Chỗ | Trạng thái |
|---|---|---|---|---|
| N1 | Bug | Trình duyệt chặn Worker thì nút Chạy kẹt mãi ở "Đang chạy…". | `frontend/src/components/CodePractice.vue:35` | Đã sửa |
| N2 | Bug | Gõ lệnh Git với tên như `constructor`, `toString` làm sân tập lỗi ngầm, không in gì. Tìm ra khi thử 300.000 lệnh ngẫu nhiên. | `frontend/src/git/sim.ts:70` | Đã sửa |
| N3 | Bug | Trang chia sẻ mất mạng cũng báo "không còn được chia sẻ". | `frontend/src/views/SharedView.vue:18` | Đã sửa |
| N4 | Bug | Gửi câu trả lời thêm rồi sang câu khác thì nhận xét của nó không tự cập nhật ở trang kết quả. | `frontend/src/views/SessionView.vue:33` | Đã sửa |
| N5 | Bug | Trang quản trị: đổi bộ lọc lúc danh sách đang tải thì kết quả không khớp bộ lọc. | `frontend/src/views/AdminView.vue:31` | Đã sửa |
| N6 | UX | Ôn tập luôn chấm theo cấp Fresher, dù bạn hay luyện cấp khác. | `frontend/src/views/ProgressView.vue:34`, `frontend/src/views/MapView.vue:63` | Đã sửa |
| N7 | Bảo trì | Luật mật khẩu lặp lại ở 3 chỗ. | `AccountController`, `PasswordResetController`, `RegisterRequest` | Đã sửa |
| N8 | Bảo trì | CI không chạy trên nhánh này, nên MySQL và Docker không được kiểm tra trước khi gộp. | `.github/workflows/ci.yml:3` | Đã sửa |
| N9 | Bảo trì | 5 job gọi AI lặp lại cùng cấu hình thử lại, và lời dặn "phải nhỏ hơn 90 giây" chỉ có ở một file. | `backend/app/Jobs/` | Đã sửa |
| N10 | Bảo trì | Đoạn bắt lỗi trùng dòng không bao giờ chạy, vì `firstOrCreate` của Laravel đã tự lo. | `backend/app/Http/Controllers/LessonController.php:125` | Đã sửa |

### Để lại, có lý do

| Mã | Vấn đề | Vì sao chưa làm |
|---|---|---|
| L1 | Giới hạn đăng nhập chỉ tính theo IP. | Đủ cho bản chạy trên máy. Khoá theo email thì kẻ xấu có thể cố tình khoá tài khoản người khác, nên cần bạn chọn trước khi đưa web lên mạng. |
| L2 | Câu hỏi đã bị quản trị viên ẩn vẫn xuất hiện khi ôn lại. | Có thể là cố ý, để không mất lịch ôn. Đây là luật nghiệp vụ, cần bạn quyết. |
| L3 | 5 cảnh báo mức vừa của `npm audit` trong bộ công cụ test. | Không nằm trong bản chạy thật. Sửa phải hạ phiên bản thư viện test. |
| L4 | Mỗi người đăng ký được 100 lượt AI, mà số tài khoản không giới hạn. | Chỉ thành vấn đề khi mở đăng ký công khai. |

## Quyết định trong lúc làm

- **CI chạy thêm trên nhánh `overnight/**`.** Máy rà soát không chạy được Docker, nên cần GitHub Actions kiểm tra MySQL và `docker compose up`. Bỏ phần đó trong `ci.yml` là về như cũ.
- **Ôn tập chấm theo cấp độ bạn chọn gần nhất** thay vì luôn là Fresher. Ai hay luyện cấp Junior sẽ thấy điểm ôn khắt khe hơn trước.
- **Code tối đa 16.000 ký tự thay vì 20.000.** Làm vậy không phải đổi cột trong database. Lời giải dài nhất hiện nay chưa tới 2.000 ký tự.
- **Hộp thư giả chỉ mở trên chính máy đang chạy.** Muốn xem từ máy khác thì bỏ `127.0.0.1:` trong `compose.yaml`.
- **Bản nháp code thắng bản trên máy chủ.** Nếu trình duyệt còn code chưa lưu thì mở lại sẽ thấy bản đó, kể cả khi máy khác đã lưu bản mới hơn.
- **Không có migration mới**, nên gộp vào hay quay lui đều không ảnh hưởng dữ liệu.

## Trạng thái cuối

| Kiểm tra | Lúc đầu | Bây giờ |
|---|---|---|
| Pint, Larastan, ESLint, vue-tsc | Sạch | Sạch |
| PHPUnit, trên cả SQLite và MySQL | 76 test | 90 test, đều đạt |
| Vitest | 71 test | 127 test, đều đạt |
| Playwright | 12 test | 13 test, đều đạt |
| CI, gồm `docker compose up` và tạo lại container `app` | Chưa có bước tạo lại | Đạt |

Không có test nào bị xoá hoặc bỏ qua.

Chưa kiểm tra được: chấm bài bằng Claude và Gemini thật (cần khoá), và nhập bằng giọng nói (cần micro).
