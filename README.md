# DevMetro

Web học và luyện phỏng vấn cho lập trình viên. Kiến thức được xếp thành các tuyến metro, mỗi bài học là một ga. Lúc phỏng vấn, bạn trả lời từng câu bằng chữ hoặc giọng nói, AI chấm trên thang 10, chỉ ra ý sai, ý thiếu, rồi hỏi xoáy thêm. Câu nào yếu sẽ tự quay lại đúng ngày cần ôn.

Mục lục: [Tính năng](#tính-năng) · [Kiến trúc](#kiến-trúc) · [Cài và chạy bằng Docker](#cài-và-chạy-bằng-docker) · [Cài để sửa code](#cài-để-sửa-code) · [Kiểm thử](#kiểm-thử) · [Thêm nội dung](#thêm-nội-dung) · [Quyết định thiết kế](#quyết-định-thiết-kế)

![Bản đồ kiến thức, dữ liệu mẫu](docs/ban-do.png)

## Tính năng

- **Bản đồ kiến thức:** 72 bài học là 72 ga trên 11 tuyến metro. Bấm một ga để xem nó nối với phần nào, học xong thì ga được tô kín. Trên điện thoại, bản đồ chuyển thành danh sách gập mở theo tuyến.
- **Lộ trình theo nghề:** Backend, Frontend hoặc Full-stack. Chọn ngôn ngữ backend và framework của mình thì các bài được xếp thành từng chặng theo đúng thứ tự nên học. Ga tiếp theo, bản đồ, trang bài và trang Tiến bộ đều đi theo lộ trình đó.
- **Hình minh hoạ và sổ tem:** mỗi bài có hình minh hoạ 2D và logo công nghệ riêng. Làm đúng hết câu kiểm tra thì được đóng tem vào sổ ở trang Tiến bộ.
- **Học trước, phỏng vấn sau:** 72 bài về nền tảng, giải thuật, Git và GitHub, HTML và CSS, ngôn ngữ, framework, dữ liệu, API, Kafka, Docker, AI... Mỗi bài mở đầu bằng một ví dụ đời thường, rồi tới nó làm gì, vai trò trong hệ thống, diễn ra từng bước, code giải thích từng dòng, những phần phỏng vấn hay hỏi sâu, khi nào không nên dùng, bài tập và 5 câu kiểm tra. Từ chuyên ngành có kèm thuật ngữ gốc trong ngoặc, ví dụ "nền tảng truyền sự kiện (event streaming platform)", và mục "Nói với người trong ngành" cho sẵn câu mẫu tiếng Việt lẫn tiếng Anh. Học xong bấm sang luyện phỏng vấn đúng mảng đó.
- **Học sâu hơn, tới Junior rồi Middle:** mỗi bài có thêm hai mức. Mức nào cũng có năm phần kiến thức kèm code, một tình huống khi đi làm để tự nghĩ trước, câu hỏi phỏng vấn kèm đáp án mẫu, một việc tự làm có tiêu chí để biết khi nào xong, từ mới của phần đó và 5 câu kiểm tra riêng. Chọn mức ở đầu bản đồ thì ga tiếp theo, số ga đã qua và nút phỏng vấn đều theo mức đó.
- **Giải thuật có hình chạy từng bước và chỗ viết code:** 10 bài từ hai con trỏ tới quy hoạch động. Bấm tiến, lùi hoặc cho tự chạy, đổi được dữ liệu vào. Mỗi bài có hai đề viết bằng JavaScript, chấm bằng test ngay trong trình duyệt, vòng lặp vô hạn cũng không treo trang. Code viết dở tự lưu trên trình duyệt.
- **Gõ lệnh Git ngay trong trang:** 12 tình huống như gộp nhánh, gỡ conflict, lấy lại commit đã mất. Hình lịch sử commit đổi theo từng lệnh, làm đúng thì được báo.
- **Bấm vào từ nào không hiểu cũng có giải thích:** hơn 1200 mục giải thích, kèm ví dụ hoặc vai trò trong hệ thống. Phần này viết sẵn nên không cần AI.
- **Trợ giảng:** mỗi phần có nút "Chưa hiểu?", hoặc bôi đen một đoạn bất kỳ rồi hỏi bằng lời của bạn. AI trả lời dựa trên đúng bài đang đọc và nhớ các câu bạn vừa hỏi. Làm sai câu kiểm tra thì hỏi được vì sao sai.
- **Yếu chỗ nào, về đúng bài đó:** câu trả lời dưới 8 điểm có link tới bài cần học, cuối buổi có danh sách bài nên học lại. Buổi phỏng vấn cấp nào thì mở đúng mức đó của bài.
- **318 câu hỏi, 15 mảng:** Vue, React, Laravel, Spring Boot, TypeScript và Node.js, SQL, PostgreSQL và Redis, Kafka và hệ thống phân tán, web, OOP và Java, cấu trúc dữ liệu và giải thuật, Git và GitHub, DevOps, AI, HR. Bốn cấp độ từ Thực tập tới Middle, mảng nào cũng có ít nhất 5 câu ở mỗi cấp, mỗi câu có bản tiếng Anh.
- **Nhận xét từng dòng như review code:** AI trích đúng chỗ bạn viết, nói đúng hay sai, gợi ý câu nên nói thay. Bấm "Sửa chỗ này" để sửa và nộp lại, bản cũ vẫn giữ để so. Đổi ý thì quay về kết quả cũ, điểm không mất.
- **Tìm nhanh bằng Ctrl K:** bài học, thuật ngữ, mảng phỏng vấn, gõ không dấu cũng được.
- **Bị hỏi về chính dự án của mình:** dán tin tuyển dụng hoặc mô tả dự án, AI soạn câu hỏi riêng.
- **Phỏng vấn bằng tiếng Anh:** chấm kiến thức bằng tiếng Việt và góp ý cách diễn đạt.
- **Tính giờ:** hết giờ thì tự nộp, tải lại trang không được thêm giờ.
- **Ôn đúng lúc:** câu trả lời yếu quay lại sau 1 ngày, câu vững thì 3, 7, 16 rồi 35 ngày.
- **Nhận xét cả buổi:** điểm mạnh và những việc cụ thể nên làm tiếp. AI quá tải thì bấm viết lại được.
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

## Kiến trúc

**Công nghệ:** Vue 3, TypeScript, Pinia, Vite · Laravel 13, Sanctum, queue · MySQL 8 · Claude API, Gemini API · Docker, GitHub Actions · PHPUnit, Larastan, Vitest, Playwright

```mermaid
flowchart LR
    browser["Trình duyệt<br/>Vue 3"] -->|"/ và /assets"| web["web<br/>Nginx"]
    browser -->|"/api, cookie đăng nhập"| web
    web -->|FastCGI| app["app<br/>Laravel, PHP-FPM"]
    app --> db[("db<br/>MySQL")]
    app -.->|"đẩy job"| db
    queue["queue<br/>Laravel worker"] -->|"lấy job, ghi kết quả"| db
    queue -->|"chấm bài, trợ giảng"| ai["Claude hoặc Gemini"]
    app -->|"đặt lại mật khẩu"| mail["mail<br/>Mailpit"]
```

Giao diện và API chung một địa chỉ nên đăng nhập bằng cookie, không cần CORS. Việc nào phải chờ AI thì `app` chỉ ghi vào hàng đợi rồi trả lời ngay, `queue` làm sau. Hàng đợi nằm luôn trong MySQL nên không cần thêm Redis.

### Một câu trả lời được chấm thế nào

1. Trình duyệt gọi `PUT /api/sessions/{id}/questions/{id}/answer`.
2. `InterviewService` lưu bài với trạng thái `grading`, đẩy job `GradeAnswer` vào queue. API trả về ngay mã 202.
3. Queue worker gọi Claude hoặc Gemini, kiểm tra kết quả rồi lưu điểm.
4. Trình duyệt hỏi lại mỗi 1,5 giây cho đến khi trạng thái là `graded` hoặc `failed`.

### Các bảng chính

```mermaid
erDiagram
    users ||--o{ interview_sessions : "có"
    interview_sessions ||--|{ session_questions : "gồm"
    questions |o--o{ session_questions : "được chụp thành"
    session_questions ||--o| answers : "có"
    answers ||--o{ answer_revisions : "các bản nộp trước"
    users ||--o{ lesson_progress : "đã học"
    users ||--o{ practice_progress : "bài code và Git"
    users ||--o{ explanations : "đã hỏi trợ giảng"
    users ||--o{ review_cards : "ôn theo"
    session_questions ||--o{ review_cards : "lần trả lời gần nhất"
```

### Thư mục

```
backend/app/
  Http/Controllers     Nhận request, gọi service
  Services             Luật nghiệp vụ: tạo buổi, nộp bài, thống kê
  Services/Ai          Chấm bằng Claude, Gemini hoặc bằng từ khoá
  Jobs                 Việc chạy ở queue
  Policies             Ai được xem buổi nào
backend/resources/lessons/     72 bài học, chia theo nhóm
backend/resources/advanced/    Hai mức Junior và Middle của từng bài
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

## Cài và chạy bằng Docker

Chỉ cần Git và [Docker Desktop](https://www.docker.com/products/docker-desktop/):

```bash
git clone https://github.com/khanhhungdev1808/interview-room.git
cd interview-room
docker compose up -d --build
```

Lệnh chạy xong thì mở http://localhost:8080. Lần đầu mất vài phút để tải và build, các lần sau chỉ vài giây. Database, bảng, câu hỏi và khoá mã hoá đều được tạo tự động.

| Muốn làm gì | Lệnh |
| --- | --- |
| Nạp tài khoản mẫu `demo@example.com` / `demo-12345` | `docker compose exec app php artisan db:seed --class=DemoSeeder --force` |
| Cấp quyền quản trị | `docker compose exec app php artisan app:make-admin ban@example.com` |
| Xem log khi có lỗi | `docker compose logs -f app queue` |
| Lấy bản mới, dữ liệu giữ nguyên | `git pull`, rồi `docker compose up -d --build` |
| Tắt, vẫn giữ dữ liệu | `docker compose down` |
| Xoá sạch, kể cả dữ liệu | `docker compose down -v` |

**Bật AI chấm bài:** chép `.env.example` thành `.env`, điền `GEMINI_API_KEY` (có gói miễn phí) hoặc `ANTHROPIC_API_KEY` (trả tiền theo lượng dùng), rồi chạy lại `docker compose up -d`. File này cũng là nơi đổi cổng khi 8080 đã có chương trình khác dùng. Email đặt lại mật khẩu xem ở http://localhost:8025, trang này chỉ mở được trên chính máy đang chạy.

| Gặp chuyện | Cách xử lý |
| --- | --- |
| Có dòng "Ở đây chưa dùng được AI" | Chưa có khoá trong `.env`, hoặc chưa chạy lại `docker compose up -d` |
| Bài báo chấm lỗi | `docker compose logs --tail 50 queue` ghi rõ lý do, ví dụ sai khoá hoặc hết lượt |
| Cổng 8080 đã có chương trình khác dùng | Đặt `WEB_PORT` trong `.env` |
| Đổi `DB_PASSWORD` xong thì web không vào được database | Mật khẩu chỉ được đặt ở lần chạy đầu tiên, sau đó phải đổi trong MySQL |

Cấu hình này dành cho máy cá nhân. Đưa lên server thì cần thêm HTTPS, mật khẩu database riêng và dịch vụ gửi mail thật.

## Cài để sửa code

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
| `backend` | `vendor/bin/pint --test` và `composer analyse` | Kiểu viết code, Larastan mức 7 |
| `frontend` | `npm run lint` và `npm test` | ESLint, màn hình, nháp, chấm code, Git thu nhỏ, hình chạy từng bước |
| `frontend` | `npm run build` | Kiểu dữ liệu (vue-tsc) và bản chạy thật |
| `frontend` | `npx playwright install chromium`, rồi `npm run e2e` | Trình duyệt thật với Laravel và queue worker, kèm kiểm tra khả năng tiếp cận ở cả hai giao diện sáng và tối |

Test không gọi AI thật. CI còn chạy đúng lệnh `docker compose up -d --build`, đăng ký thử một tài khoản, rồi tạo lại container `app` để chắc web không đứt.

Muốn chạy test backend trên MySQL như CI thì đặt `DB_CONNECTION=mysql` cùng `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` trước lệnh `php artisan test`. Dùng một database riêng, vì test sẽ xoá sạch nó.

API được mô tả trong [docs/openapi.json](docs/openapi.json). Có test đối chiếu file này với route, nên tài liệu không bị cũ.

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

## Thêm nội dung

Sửa hoặc thêm bài học: sửa file trong `backend/resources/lessons`, rồi chạy `php artisan test --filter=LessonTest` để soát lỗi. Thêm thuật ngữ nền thì sửa `backend/resources/glossary.json`, thuật ngữ riêng của một bài nằm ngay trong `terms` của bài đó.

Phần Junior và Middle nằm trong `backend/resources/advanced/junior` và `backend/resources/advanced/middle`, chia file giống hệt `lessons`. Bài nào cũng phải có đủ hai mức, thiếu thì `LessonTest` sẽ báo.

Bài viết code nằm trong `tasks`, bài gõ lệnh Git nằm trong `drills` của bài học. `npm test` chạy thử mọi lời giải mẫu, và chạy lại từng bài Git trên Git thật để chắc bản thu nhỏ cho ra cùng kết quả.

Lộ trình theo nghề nằm trong `frontend/src/roads.ts`. `npm test` báo nếu lộ trình có bài không tồn tại, hoặc xếp một bài trước bài cần biết trước nó.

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
