# Phòng phỏng vấn thử

Web luyện phỏng vấn cho lập trình viên. Bạn chọn mảng và cấp độ, trả lời từng câu bằng chữ hoặc giọng nói. AI chấm trên thang 10, chỉ ra ý sai, ý thiếu, rồi hỏi xoáy thêm một câu. Kết quả được lưu để biết mình yếu chủ đề nào.

![Trang chủ](docs/trang-chu.png)

**Công nghệ:** Vue 3, TypeScript, Pinia, Vite · Laravel 13, Sanctum, queue · MySQL 8 · Claude API · Docker, GitHub Actions

## Chạy trên máy

Cần PHP 8.3 trở lên (có `pdo_mysql`), Composer, Node 22 và MySQL 8.

```sql
CREATE DATABASE interview_room;
CREATE USER 'interview'@'%' IDENTIFIED BY 'interview';
GRANT ALL ON interview_room.* TO 'interview'@'%';
```

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
```

Mở ba cửa sổ terminal:

| Thư mục | Lệnh | Việc |
| --- | --- | --- |
| `backend` | `php artisan serve` | API ở cổng 8000 |
| `backend` | `php artisan queue:work` | Chấm bài. Thiếu lệnh này, bài sẽ đứng mãi ở "đang chấm" |
| `frontend` | `npm install`, rồi `npm run dev` | Giao diện ở http://localhost:5173 |

Muốn AI chấm thật, điền `ANTHROPIC_API_KEY` trong `backend/.env` rồi chạy lại hai lệnh `artisan`. Khi bỏ trống, điểm chỉ được ước lượng bằng cách so từ khoá và giao diện có ghi rõ điều đó.

## Chạy bằng Docker

```bash
cp backend/.env.example backend/.env
docker compose build
docker compose run --rm --no-deps app php artisan key:generate --show   # chép kết quả vào APP_KEY trong backend/.env
docker compose up -d
```

Mở http://localhost:8080. Mật khẩu database trong `compose.yaml` chỉ dành cho máy cá nhân, hãy đổi trước khi đưa lên server.

## Kiểm thử

```bash
cd backend && php artisan test      # mặc định dùng SQLite trong bộ nhớ, CI chạy trên MySQL
cd frontend && npm test && npm run build
```

Test không gọi AI thật: `Interviewer` được thay bằng `tests/Fakes/FakeInterviewer.php`.

## Một câu trả lời được chấm thế nào

1. Trình duyệt gọi `PUT /api/sessions/{id}/questions/{id}/answer`.
2. `InterviewService` lưu bài với trạng thái `grading`, đẩy job `GradeAnswer` vào queue. API trả về ngay mã 202.
3. Queue worker gọi Claude API, kiểm tra kết quả rồi lưu điểm.
4. Trình duyệt hỏi lại mỗi 1,5 giây cho đến khi trạng thái là `graded` hoặc `failed`.

```mermaid
erDiagram
    users ||--o{ interview_sessions : "có"
    interview_sessions ||--|{ session_questions : "gồm"
    questions |o--o{ session_questions : "được chụp thành"
    session_questions ||--o| answers : "có"
```

## Quyết định thiết kế

- **Chấm bài qua queue.** Gọi AI mất nhiều giây. Làm ngay trong request sẽ giữ PHP worker và dễ timeout. Job tự thử lại tối đa 3 lần.
- **Cột `attempt` chống ghi đè.** Người dùng có thể nộp lại khi job cũ còn sót. Mỗi job chỉ được ghi vào đúng lần nộp của nó.
- **Chụp lại câu hỏi vào `session_questions`.** Sửa ngân hàng câu hỏi không làm sai lịch sử cũ. Đổi lại, dữ liệu bị lặp một phần.
- **Interface `Interviewer`.** Đổi nhà cung cấp AI hoặc thay bằng bản giả khi test mà không sửa phần còn lại.
- **Cookie httpOnly thay vì token trong localStorage.** Script lạ không đọc được phiên đăng nhập. Frontend và API chung một origin nên không cần CORS, nhưng phải có CSRF token.
- **Ẩn đáp án tới khi chấm xong.** API chỉ trả `key_points` cho câu đã chấm hoặc bỏ qua, nên không xem trước được bằng DevTools.
- **Giới hạn lượt AI theo người dùng.** Mặc định 15 lần mỗi phút và 100 lần mỗi ngày (`INTERVIEW_DAILY_LIMIT`).
- **Trả 404 khi mở buổi của người khác.** Mã 403 sẽ để lộ rằng buổi đó có tồn tại.

## Cấu trúc

```
backend/app/
  Http/Controllers     Nhận request, gọi service
  Services             Luật nghiệp vụ: tạo buổi, nộp bài, thống kê
  Services/Ai          Chấm bằng Claude hoặc bằng từ khoá
  Jobs                 Việc chạy ở queue
  Policies             Ai được xem buổi nào
backend/database/data/questions.json   Ngân hàng 56 câu hỏi
frontend/src/
  views, components    Màn hình
  composables          Polling, lưu nháp, giọng nói
  api.ts               Mọi lời gọi API
```

Thêm câu hỏi: sửa `questions.json` rồi chạy `php artisan db:seed`. Lệnh này chạy lại nhiều lần vẫn an toàn.

## Hướng phát triển

- Trang quản trị ngân hàng câu hỏi
- Quên mật khẩu, xác minh email
- Phỏng vấn bằng tiếng Anh
- Thay polling bằng WebSocket (Laravel Reverb)
