# DevMetro

Web học và luyện phỏng vấn cho lập trình viên. Kiến thức được xếp thành các tuyến metro, mỗi bài học là một ga. Lúc phỏng vấn, bạn trả lời từng câu bằng chữ hoặc giọng nói, AI chấm trên thang 10, chỉ ra ý sai, ý thiếu, rồi hỏi xoáy thêm. Câu nào yếu sẽ tự quay lại đúng ngày cần ôn.

![Bản đồ kiến thức, dữ liệu mẫu](docs/ban-do.png)

## Tính năng

- **Bản đồ kiến thức:** 64 bài học là 64 ga trên 11 tuyến metro. Bấm một ga để xem nó nối với phần nào, học xong thì ga được tô kín. Trên điện thoại, bản đồ chuyển thành danh sách gập mở theo tuyến.
- **Hình minh hoạ và sổ tem:** mỗi bài có hình minh hoạ 2D và logo công nghệ riêng. Làm đúng hết câu kiểm tra thì được đóng tem vào sổ ở trang Tiến bộ.
- **Học trước, phỏng vấn sau:** 64 bài về giải thuật, Git và GitHub, ngôn ngữ, framework, dữ liệu, API, Kafka, Docker, AI... Mỗi bài mở đầu bằng một ví dụ đời thường, rồi tới nó làm gì, vai trò trong hệ thống, diễn ra từng bước, code giải thích từng dòng, những phần phỏng vấn hay hỏi sâu, khi nào không nên dùng, bài tập và 5 câu kiểm tra. Từ chuyên ngành có kèm thuật ngữ gốc trong ngoặc, ví dụ "nền tảng truyền sự kiện (event streaming platform)", và mục "Nói với người trong ngành" cho sẵn câu mẫu tiếng Việt lẫn tiếng Anh. Học xong bấm sang luyện phỏng vấn đúng mảng đó.
- **Giải thuật có hình chạy từng bước và chỗ viết code:** 10 bài từ hai con trỏ tới quy hoạch động. Bấm tiến, lùi hoặc cho tự chạy, đổi được dữ liệu vào. Mỗi bài có hai đề viết bằng JavaScript, chấm bằng test ngay trong trình duyệt, vòng lặp vô hạn cũng không treo trang.
- **Gõ lệnh Git ngay trong trang:** 12 tình huống như gộp nhánh, gỡ conflict, lấy lại commit đã mất. Hình lịch sử commit đổi theo từng lệnh, làm đúng thì được báo.
- **Bấm vào từ nào không hiểu cũng có giải thích:** hơn 480 thuật ngữ, kèm ví dụ hoặc vai trò trong hệ thống. Phần này viết sẵn nên không cần AI.
- **Trợ giảng:** mỗi phần có nút "Chưa hiểu?", hoặc bôi đen một đoạn bất kỳ rồi hỏi bằng lời của bạn. AI trả lời dựa trên đúng bài đang đọc và nhớ các câu bạn vừa hỏi. Làm sai câu kiểm tra thì hỏi được vì sao sai.
- **Yếu chỗ nào, về đúng bài đó:** câu trả lời dưới 8 điểm có link tới bài cần học, cuối buổi có danh sách bài nên học lại.
- **130 câu hỏi, 15 mảng:** Vue, React, Laravel, Spring Boot, TypeScript và Node.js, SQL, PostgreSQL và Redis, Kafka và hệ thống phân tán, web, OOP và Java, cấu trúc dữ liệu và giải thuật, Git và GitHub, DevOps, AI, HR. Ba cấp độ, mỗi câu có bản tiếng Anh.
- **Nhận xét từng dòng như review code:** AI trích đúng chỗ bạn viết, nói đúng hay sai, gợi ý câu nên nói thay. Bấm "Sửa chỗ này" để sửa và nộp lại, bản cũ vẫn giữ để so.
- **Tìm nhanh bằng Ctrl K:** bài học, thuật ngữ, mảng phỏng vấn, gõ không dấu cũng được.
- **Bị hỏi về chính dự án của mình:** dán tin tuyển dụng hoặc mô tả dự án, AI soạn câu hỏi riêng.
- **Phỏng vấn bằng tiếng Anh:** chấm kiến thức bằng tiếng Việt và góp ý cách diễn đạt.
- **Tính giờ:** hết giờ thì tự nộp, tải lại trang không được thêm giờ.
- **Ôn đúng lúc:** câu trả lời yếu quay lại sau 1 ngày, câu vững thì 3, 7, 16 rồi 35 ngày.
- **Nhận xét cả buổi:** điểm mạnh và những việc cụ thể nên làm tiếp.
- **Tiến bộ:** điểm từng buổi, lịch luyện, chuỗi ngày liên tiếp, chủ đề yếu nhất.
- **Chia sẻ kết quả** bằng link, ngừng chia sẻ lúc nào cũng được.
- **Quản trị ngân hàng câu hỏi**, quên mật khẩu, đổi mật khẩu, xoá tài khoản.

![Một bài học](docs/bai-hoc.png)

![Bài giải thuật chạy từng bước](docs/giai-thuat.png)

![Gõ lệnh Git và xem lịch sử commit đổi theo](docs/git.png)

![Trợ giảng, câu trả lời mẫu](docs/tro-giang.png)

![Phòng phỏng vấn](docs/phong.png)

![Bài chấm từng dòng, nhận xét mẫu](docs/review.png)

![Trang tiến bộ, dữ liệu mẫu](docs/tien-bo.png)

**Công nghệ:** Vue 3, TypeScript, Pinia, Vite · Laravel 13, Sanctum, queue · MySQL 8 · Claude API, Gemini API · Docker, GitHub Actions · PHPUnit, Larastan, Vitest, Playwright

## Chạy nhanh bằng Docker

Chỉ cần [Docker Desktop](https://www.docker.com/products/docker-desktop/). Ở thư mục gốc của dự án:

```bash
docker compose up -d --build
```

Lệnh chạy xong thì mở http://localhost:8080. Lần đầu mất vài phút để tải và build, các lần sau chỉ vài giây. Database, bảng, câu hỏi và khoá mã hoá đều được tạo tự động.

| Muốn làm gì | Lệnh |
| --- | --- |
| Nạp tài khoản mẫu `demo@example.com` / `demo-12345` | `docker compose exec app php artisan db:seed --class=DemoSeeder --force` |
| Cấp quyền quản trị | `docker compose exec app php artisan app:make-admin ban@example.com` |
| Xem log khi có lỗi | `docker compose logs -f app queue` |
| Tắt, vẫn giữ dữ liệu | `docker compose down` |
| Xoá sạch, kể cả dữ liệu | `docker compose down -v` |

**Bật AI chấm bài:** chép `.env.example` thành `.env`, điền `GEMINI_API_KEY` (có gói miễn phí) hoặc `ANTHROPIC_API_KEY` (trả tiền theo lượng dùng), rồi chạy lại `docker compose up -d`. File này cũng là nơi đổi cổng khi 8080 đã có chương trình khác dùng. Email đặt lại mật khẩu xem ở http://localhost:8025.

Cấu hình này dành cho máy cá nhân. Đưa lên server thì cần thêm HTTPS, mật khẩu database riêng và dịch vụ gửi mail thật.

## Chạy không cần Docker, để sửa code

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

Muốn AI chấm thật, điền `GEMINI_API_KEY` hoặc `ANTHROPIC_API_KEY` trong `backend/.env` rồi chạy lại hai lệnh `artisan`. Khi bỏ trống, điểm chỉ được ước lượng bằng cách so từ khoá và giao diện có ghi rõ điều đó.

### Tài khoản mẫu và quản trị

```bash
php artisan db:seed --class=DemoSeeder      # demo@example.com / demo-12345, có sẵn 12 buổi mẫu
php artisan app:make-admin ban@example.com  # cấp quyền quản trị cho tài khoản đã đăng ký
```

Mật khẩu tài khoản mẫu nằm công khai ở đây, đừng cấp quyền quản trị cho nó trên server thật. Khi chạy trên máy, email đặt lại mật khẩu được ghi vào `backend/storage/logs/laravel.log`.

## Kiểm thử

| Thư mục | Lệnh | Kiểm tra |
| --- | --- | --- |
| `backend` | `php artisan test` | Luật nghiệp vụ, phân quyền, API. Trên máy dùng SQLite, CI dùng MySQL |
| `backend` | `composer analyse` | Larastan mức 7 |
| `frontend` | `npm run lint` và `npm test` | ESLint, composable và form |
| `frontend` | `npx playwright install chromium`, rồi `npm run e2e` | Trình duyệt thật với Laravel và queue worker, kèm kiểm tra khả năng tiếp cận ở cả hai giao diện sáng và tối |

Test không gọi AI thật. CI còn build image Docker và chạy thử cả hệ thống.

API được mô tả trong [docs/openapi.json](docs/openapi.json). Có test đối chiếu file này với route, nên tài liệu không bị cũ.

## Một câu trả lời được chấm thế nào

1. Trình duyệt gọi `PUT /api/sessions/{id}/questions/{id}/answer`.
2. `InterviewService` lưu bài với trạng thái `grading`, đẩy job `GradeAnswer` vào queue. API trả về ngay mã 202.
3. Queue worker gọi Claude hoặc Gemini, kiểm tra kết quả rồi lưu điểm.
4. Trình duyệt hỏi lại mỗi 1,5 giây cho đến khi trạng thái là `graded` hoặc `failed`.

```mermaid
erDiagram
    users ||--o{ interview_sessions : "có"
    interview_sessions ||--|{ session_questions : "gồm"
    questions |o--o{ session_questions : "được chụp thành"
    session_questions ||--o| answers : "có"
    answers ||--o{ answer_revisions : "các bản nộp trước"
    users ||--o{ lesson_progress : "đã học"
    users ||--o{ explanations : "đã hỏi trợ giảng"
    users ||--o{ review_cards : "ôn theo"
    session_questions ||--o{ review_cards : "lần trả lời gần nhất"
```

## Quyết định thiết kế

- **Chấm bài qua queue.** Gọi AI mất nhiều giây. Làm ngay trong request sẽ giữ PHP worker và dễ timeout. Job tự thử lại tối đa 3 lần.
- **Cột `attempt` chống ghi đè.** Người dùng có thể nộp lại khi job cũ còn sót. Mỗi job chỉ được ghi vào đúng lần nộp của nó.
- **Chụp lại câu hỏi vào `session_questions`.** Sửa ngân hàng câu hỏi không làm sai lịch sử cũ. Đổi lại, dữ liệu bị lặp một phần.
- **Chỉ nhận trích dẫn có thật.** Nhận xét của AI phải kèm một đoạn chép nguyên văn từ bài làm. Đoạn nào không có trong bài thì bị bỏ, nên không có nhận xét về câu bạn chưa từng viết.
- **Lịch ôn theo hộp Leitner.** Dễ hiểu và dễ kiểm thử hơn SM-2, đủ dùng khi mỗi câu chỉ có một điểm số. Lịch được cập nhật trong cùng transaction chốt điểm, nên bấm kết thúc hai lần không đẩy câu đi hai lần.
- **Lưu giờ UTC, tính ngày theo giờ Việt Nam.** Luyện lúc 6 giờ sáng ở Việt Nam vẫn là hôm qua theo UTC, tính sai thì mất chuỗi ngày.
- **Quên mật khẩu không để lộ tài khoản.** Nội dung và thời gian phản hồi giống nhau dù email có tồn tại hay không.
- **Interface `Interviewer`.** Đổi nhà cung cấp AI hoặc thay bằng bản giả khi test mà không sửa phần còn lại.
- **Cookie httpOnly thay vì token trong localStorage.** Script lạ không đọc được phiên đăng nhập. Frontend và API chung một origin nên không cần CORS, nhưng phải có CSRF token.
- **Ẩn đáp án tới khi chấm xong.** API chỉ trả `key_points` cho câu đã chấm hoặc bỏ qua, nên không xem trước được bằng DevTools.
- **Bài học nằm trong file, không nằm trong database.** Nội dung đi cùng mã nguồn nên sửa qua pull request và có test soát lỗi soạn bài. Database chỉ giữ tiến độ từng người.
- **Giải thích thuật ngữ viết sẵn, AI chỉ lo phần hỏi thêm.** Bấm vào là hiện ngay, đúng như nội dung đã soát, và vẫn dùng được khi không có API key.
- **Đồng hồ chạy ở trình duyệt.** Người rành kỹ thuật vẫn lách được. Chấp nhận vì đây là công cụ tự luyện, không phải bài thi.
- **Giới hạn lượt AI theo người dùng.** Mặc định 15 lần mỗi phút và 100 lần mỗi ngày (`INTERVIEW_DAILY_LIMIT`).
- **Trả 404 khi mở buổi của người khác.** Mã 403 sẽ để lộ rằng buổi đó có tồn tại.

## Cấu trúc

```
backend/app/
  Http/Controllers     Nhận request, gọi service
  Services             Luật nghiệp vụ: tạo buổi, nộp bài, thống kê
  Services/Ai          Chấm bằng Claude, Gemini hoặc bằng từ khoá
  Jobs                 Việc chạy ở queue
  Policies             Ai được xem buổi nào
backend/resources/lessons/     64 bài học, chia theo nhóm
backend/resources/glossary.json        Thuật ngữ nền và các tên gọi của từng bài
backend/database/data/questions.json   Ngân hàng câu hỏi gốc
frontend/e2e/          Test trên trình duyệt thật
frontend/src/
  views, components    Màn hình
  composables          Polling, lưu nháp, đồng hồ, giọng nói
  visuals/             Hình chạy từng bước của các bài giải thuật
  code/                Ô soạn code và phần chấm bằng test trong Web Worker
  git/                 Git thu nhỏ cho phần gõ lệnh
  metro.ts             Vị trí các ga và tuyến trên bản đồ
  art.ts               Hình cho từng ga, chọn từ `assets/`
  api.ts               Mọi lời gọi API
  artifact/            Phần thay cho máy chủ khi chạy trong artifact của Claude
```

Sửa hoặc thêm bài học: sửa file trong `backend/resources/lessons`, rồi chạy `php artisan test --filter=LessonTest` để soát lỗi. Thêm thuật ngữ nền thì sửa `backend/resources/glossary.json`, thuật ngữ riêng của một bài nằm ngay trong `terms` của bài đó.

Bài viết code nằm trong `tasks`, bài gõ lệnh Git nằm trong `drills` của bài học. `npm test` chạy thử mọi lời giải mẫu, và chạy lại từng bài Git trên Git thật để chắc bản thu nhỏ cho ra cùng kết quả.

Bài mới cần thêm một ô toạ độ trong `frontend/src/metro.ts` và một hình trong `frontend/src/art.ts`. Thiếu hình thì `npm test` sẽ báo.

Thêm câu hỏi ở trang quản trị, hoặc thêm vào `questions.json` rồi chạy `php artisan db:seed`. Lệnh này chỉ thêm câu còn thiếu, không ghi đè câu đã sửa ở trang quản trị.

## Bản chạy trong artifact của Claude

`npm run build:artifact` tạo `frontend/dist-artifact` từ cùng giao diện này. Bản đó không có máy chủ: `src/artifact/api.ts` giữ luật nghiệp vụ ngay trong trang, dữ liệu và AI dùng khả năng có sẵn của artifact. Vì vậy, luật chọn câu và lịch ôn nằm ở hai nơi, sửa một bên thì phải sửa bên kia.

## Nguồn hình

Hình minh hoạ là Fluent Emoji Flat của Microsoft (MIT), logo công nghệ lấy từ SVG Logos (CC0). Chi tiết ở [frontend/src/assets/NGUON.md](frontend/src/assets/NGUON.md).

## Hướng phát triển

- Xác minh email khi đăng ký
- Bật đồng hồ và chấm giờ ở máy chủ
- Thay polling bằng WebSocket (Laravel Reverb)
