import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'

/** Đăng nhập qua giao diện một lần rồi dùng lại phiên đó, vì máy chủ giới hạn số lần đăng nhập mỗi phút. */
let session: Awaited<ReturnType<BrowserContext['cookies']>> | undefined
async function login(page: Page) {
  if (session) {
    await page.context().addCookies(session)
    await page.goto('/')
    return void (await expect(page.getByRole('link', { name: 'Tiến bộ' })).toBeVisible())
  }
  await page.goto('/dang-nhap')
  await page.getByLabel('Email').fill('demo@example.com')
  await page.getByLabel('Mật khẩu').fill('demo-12345')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('link', { name: 'Tiến bộ' })).toBeVisible()
  session = await page.context().cookies()
}

test('từ đăng ký đến chia sẻ kết quả', async ({ page, browser }) => {
  await page.goto('/dang-ky')
  await page.getByLabel('Tên của bạn').fill('Người mới')
  await page.getByLabel('Email').fill(`moi${Date.now()}@example.com`)
  await page.getByLabel('Mật khẩu, từ 8 ký tự').fill('mat-khau-dai')
  await page.getByLabel('Nhập lại mật khẩu').fill('mat-khau-dai')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()

  await expect(page.getByText('0 trên 72 ga đã qua')).toBeVisible()
  await page.getByRole('link', { name: 'Luyện tập' }).click()
  await page.getByRole('radio', { name: '3', exact: true }).check()
  await page.getByRole('button', { name: 'Vào phòng phỏng vấn' }).click()
  await expect(page.getByText('Câu 1 trên 3')).toBeVisible()

  // Bài đang viết còn nguyên sau khi tải lại trang.
  const answer = page.getByLabel('Câu trả lời của bạn')
  await answer.fill('ref bọc mọi kiểu giá trị và đọc qua value')
  await page.reload()
  await expect(answer).toHaveValue('ref bọc mọi kiểu giá trị và đọc qua value')

  await page.getByRole('button', { name: 'Nộp câu trả lời' }).click()
  await expect(page.getByText('/10')).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await page.getByRole('button', { name: 'Bỏ qua' }).click()
  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await page.getByRole('button', { name: 'Bỏ qua' }).click()
  await page.getByRole('button', { name: 'Xem kết quả' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('trên 10')

  await page.getByRole('button', { name: 'Tạo link chia sẻ' }).click()
  const link = await page.getByLabel('Link chia sẻ').inputValue()
  const guest = await (await browser.newContext()).newPage()
  await guest.goto(link)
  await expect(guest.getByRole('heading', { level: 1 })).toContainText('trên 10')
  await expect(guest.getByText('Nhờ người khác góp ý')).toHaveCount(0)

  await page.getByRole('button', { name: 'Ngừng chia sẻ' }).click()
  await expect(page.getByRole('button', { name: 'Tạo link chia sẻ' })).toBeVisible()
  await guest.reload()
  await expect(guest.getByText('không còn được chia sẻ')).toBeVisible()
})

test('ôn câu đến hạn từ trang chủ', async ({ page }) => {
  await login(page)
  await expect(page.getByText(/\d+ câu đến hạn ôn/)).toBeVisible()
  await page.getByRole('button', { name: 'Ôn ngay' }).click()
  await expect(page.getByText(/^Câu 1 trên/)).toBeVisible()
})

test('trang riêng tư đưa khách về đăng nhập rồi quay lại đúng chỗ', async ({ page }) => {
  await page.goto('/tien-bo')
  await page.getByLabel('Email').fill('demo@example.com')
  await page.getByLabel('Mật khẩu').fill('demo-12345')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(/5174\/tien-bo$/)
  await page.goto('/quan-tri')
  await expect(page).toHaveURL(/5174\/$/)
})

test('học một bài rồi sang luyện phỏng vấn đúng mảng', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Bản đồ', exact: true }).click()
  // Bấm một ga thì thẻ mở ngay cạnh, Esc đóng lại.
  await page.getByRole('button', { name: /^Kafka/ }).click()
  await expect(page.getByRole('group', { name: 'Kafka', exact: true }).getByRole('link', { name: 'Vào ga học' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('group', { name: 'Kafka', exact: true })).toHaveCount(0)

  await page.getByLabel('Tìm bài hoặc thuật ngữ').fill('phan tan partition')
  await expect(page.getByText('Không có bài nào khớp')).toBeVisible()
  await page.getByLabel('Tìm bài hoặc thuật ngữ').fill('partition')
  await page.getByRole('link', { name: /^Kafka/ }).last().click()

  // Chọn sai trước để lấy đáp án, rồi làm lại cho đúng.
  const groups = page.locator('fieldset')
  await expect(groups).toHaveCount(5)
  for (let i = 0; i < 5; i++) await groups.nth(i).getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Chấm bài' }).click()
  await expect(page.getByText('đáp án đúng')).toHaveCount(5)
  const right = await groups.evaluateAll((all) => all.map((f) => [...f.querySelectorAll('label')].findIndex((l) => l.textContent!.includes('đáp án đúng'))))
  await page.getByRole('button', { name: 'Làm lại' }).click()
  for (let i = 0; i < 5; i++) await groups.nth(i).getByRole('radio').nth(right[i]!).check()
  await page.getByRole('button', { name: 'Chấm bài' }).click()
  await expect(page.getByText('Đúng hết, bài này đã xong.')).toBeVisible()

  await expect(page.getByText('Đã đóng tem ga này')).toBeVisible()

  await page.getByRole('link', { name: 'Luyện phỏng vấn phần này' }).click()
  await expect(page.getByRole('radio', { name: 'Kafka và hệ thống phân tán' })).toBeChecked()
  await page.goto('/hoc')
  await expect(page.getByText(/^[1-9]\d* trên 72 ga đã qua/)).toBeVisible()
})

test('học sâu mức Junior: tình huống, việc tự làm, kiểm tra và tiến độ riêng', async ({ page }) => {
  await login(page)
  await page.goto('/hoc/redis?muc=junior')
  await expect(page.getByRole('heading', { name: 'Kiểm tra mức Junior' })).toBeVisible()
  await page.getByRole('button', { name: 'Mình đã nghĩ xong, xem cách xử lý' }).click()
  await page.getByRole('button', { name: 'Xem đáp án mẫu' }).first().click()

  const { questions } = await page.evaluate(async () => {
    const lesson = (await (await fetch('/api/lessons/redis')).json()).data
    return { questions: lesson.levels.junior.quiz.length as number }
  })
  expect(questions).toBe(5)
  // Tiêu chí của việc tự làm còn nguyên khi mở lại.
  const first = page.getByRole('group', { name: 'Xong khi' }).getByRole('checkbox').first()
  await first.check()
  await page.reload()
  await expect(first).toBeChecked()

  // Đáp án đúng đọc từ file nội dung, vì API không gửi đáp án xuống trình duyệt.
  const all = JSON.parse(readFileSync('../backend/resources/advanced/junior/07-data.json', 'utf8')) as Record<string, { quiz: { answer: number }[] }>
  for (const [i, q] of all.redis!.quiz.entries()) await page.locator(`input[name=q${i}]`).nth(q.answer).check()
  await page.getByRole('button', { name: 'Chấm bài' }).click()
  await expect(page.getByText('Bạn đã xong mức Junior của bài này')).toBeVisible()

  // Mức Junior xong không có nghĩa mức Cơ bản đã xong.
  await page.goto('/tien-bo')
  await expect(page.getByRole('region', { name: 'Đã học tới đâu' }).or(page.locator('.levels'))).toContainText('1/72')
})

test('chọn lộ trình theo nghề: ga tiếp theo, trang bài và tiến độ đều đi theo', async ({ page }) => {
  await login(page)
  await page.goto('/')
  await page.getByRole('radio', { name: 'Backend' }).check({ force: true })
  await page.getByLabel('Ngôn ngữ backend').selectOption('Java và Spring Boot')
  await expect(page.getByText(/^Ga tiếp theo, chặng 1 trên 9/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /^3\. Web và API/ })).toBeVisible()
  const list = page.locator('.lines')
  await expect(list.getByRole('link', { name: /^Spring Boot/ })).toBeVisible()
  await expect(list.getByRole('link', { name: /^Laravel/ })).toHaveCount(0)

  // Bài trong lộ trình dẫn sang bài kế của lộ trình, không theo tuyến.
  await page.goto('/hoc/rest')
  await expect(page.getByText('lộ trình Backend, chặng 3: Web và API')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ga tiếp theo: Spring Boot' })).toBeVisible()
  // Bài ngoài lộ trình vẫn học được, dẫn đường theo tuyến như cũ.
  await page.goto('/hoc/graphql')
  await expect(page.getByText(/tuyến API và giao tiếp, ga \d trên 7/)).toBeVisible()

  await page.goto('/tien-bo')
  await expect(page.getByRole('heading', { name: 'Đã học tới đâu, lộ trình Backend' })).toBeVisible()
  await expect(page.locator('.levels')).toContainText('/49')
})

test('chỗ nào không hiểu cũng có giải thích', async ({ page }) => {
  await login(page)
  await page.goto('/hoc/kafka')
  // Bấm thuật ngữ thì ra thẻ giải thích, Esc trả con trỏ về đúng chữ vừa bấm.
  const term = page.getByRole('button', { name: 'partition, xem giải thích', exact: true }).first()
  await term.click()
  const card = page.getByRole('dialog', { name: 'Giải thích: Partition' })
  await expect(card.getByText('Ví dụ:')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  await expect(term).toBeFocused()

  // Từ lạ nằm ngay trong thẻ cũng bấm tiếp được, và quay lại được thẻ trước.
  await term.click()
  await card.getByRole('button', { name: 'topic, xem giải thích' }).click()
  await page.getByRole('dialog', { name: 'Giải thích: Topic' }).getByRole('button', { name: 'Quay lại Partition' }).click()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(term).toBeFocused()

  // Máy chủ thử nghiệm không có AI, trợ giảng vẫn đưa được giải thích có sẵn.
  await page.getByRole('button', { name: /^Chưa hiểu/ }).nth(2).click()
  const tutor = page.getByRole('dialog', { name: 'Trợ giảng' })
  await expect(tutor.getByText('Giải thích có sẵn')).toBeVisible()
  await expect(tutor.getByText('chưa bật AI')).toBeVisible()
  await tutor.getByRole('button', { name: 'Đóng' }).click()

  // Gõ một từ lạ trong ô tìm nhanh cũng ra.
  await page.keyboard.press('Control+k')
  await page.keyboard.type('cors')
  await page.getByRole('option', { name: /CORS/ }).first().click()
  await expect(page.getByRole('dialog', { name: 'Giải thích: CORS' })).toBeVisible()
})

test('trả lời chưa tốt thì được dẫn về đúng bài', async ({ page }) => {
  await login(page)
  await page.goto('/luyen?mang=laravel')
  await page.getByRole('radio', { name: '3', exact: true }).check()
  await page.getByRole('button', { name: 'Vào phòng phỏng vấn' }).click()
  await page.getByRole('button', { name: 'Bỏ qua' }).click()
  const link = page.getByRole('link', { name: /^Nên xem lại bài/ })
  await expect(link).toHaveAttribute('href', /^\/hoc\//)
})

test('bấm từ khoá trong bài chấm, sang học rồi quay lại đúng câu đang xem', async ({ page }) => {
  await login(page)
  await page.goto('/luyen?mang=spring')
  await page.getByRole('radio', { name: '3', exact: true }).check()
  await page.getByRole('button', { name: 'Vào phòng phỏng vấn' }).click()
  await page.getByLabel('Câu trả lời của bạn').fill('Spring tạo proxy bao quanh bean để commit transaction, gặp lỗi thì rollback.')
  await page.getByRole('button', { name: 'Nộp câu trả lời' }).click()
  await expect(page.getByText('/10')).toBeVisible({ timeout: 15_000 })
  const question = await page.locator('h1').textContent()

  // Trong bài về Spring, rollback là của transaction chứ không phải rollback bản deploy.
  await page.getByRole('listitem').getByRole('button', { name: 'rollback, xem giải thích' }).first().click()
  await page.getByRole('link', { name: 'Học bài Transaction và ACID' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Transaction và ACID')
  await page.getByRole('link', { name: 'Quay lại câu đang xem' }).click()
  await expect(page.locator('h1')).toHaveText(question!)
  await expect(page.getByText('/10')).toBeVisible()
})

test('học giải thuật: xem từng bước, viết code, chấm bằng test và lưu lại bài làm', async ({ page }) => {
  await login(page)
  await page.goto('/hoc/binary-search')
  await expect(page.getByText('Bước 1/5')).toBeVisible()
  await page.getByRole('button', { name: 'Tiến' }).click()
  await expect(page.getByText(/^Số ở giữa là 23/)).toBeVisible()
  await page.getByLabel('Số cần tìm').fill('abc')
  await page.getByRole('button', { name: 'Chạy với dữ liệu này' }).click()
  await expect(page.getByText('Số cần tìm: nhập số nguyên.')).toBeVisible()

  const write = async (code: string) => {
    await page.getByRole('textbox', { name: 'Code của bài Tìm kiếm nhị phân' }).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.insertText(code)
    await page.keyboard.press('ControlOrMeta+Enter')
  }
  await write('function search() {\n  while (true) {}\n}')
  await expect(page.getByText('Quá 3 giây')).toBeVisible({ timeout: 10_000 })
  await write('function search(nums, target) {\n  return nums.indexOf(target)\n}')
  await expect(page.getByText('Đạt hết 6 test.')).toBeVisible()
  await expect(page.getByText('Đã giải 1 trên 2 bài')).toBeVisible()
  await page.reload()
  await expect(page.getByText('nums.indexOf')).toBeVisible()
  await expect(page.getByText('Đã giải 1 trên 2 bài')).toBeVisible()
})

test('gõ lệnh Git trong trang và được báo khi làm đúng', async ({ page }) => {
  await login(page)
  await page.goto('/hoc/git-conflict')
  const command = page.getByLabel('Gõ lệnh')
  const type = async (text: string) => {
    await command.fill(text)
    await command.press('Enter')
  }
  await type('git merge gio-mo-cua')
  await expect(page.getByText('Automatic merge failed')).toBeVisible()
  await expect(page.getByText('gio.txt (conflict)')).toBeVisible()
  await type('echo "Mở cửa lúc 9:00" > gio.txt && git add .')
  await type('git commit')
  await expect(page.getByText('Đúng rồi.')).toBeVisible()
  await expect(page.getByText('Đã làm 1 trên 2 bài')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Đã làm 1 trên 2 bài')).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`dễ tiếp cận và không tràn ngang trên điện thoại (${scheme})`, async ({ page }) => {
    // Tắt chuyển động, vì đo độ tương phản lúc trang còn đang hiện dần thì ra kết quả sai.
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 360, height: 740 })
    await login(page)
    for (const url of ['/', '/luyen', '/hoc/kafka', '/hoc/graph', '/hoc/sorting', '/hoc/git-branch', '/hoc/nginx?muc=junior', '/hoc/docker?muc=middle', '/hoc/clean-code', '/hoc/architecture?muc=middle', '/tien-bo', '/tai-khoan', '/phong/1']) {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/^Đang/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(360)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      expect(violations.map((v) => `${url} ${v.id}: ${v.nodes[0]!.html}`)).toEqual([])
    }
  })
}

test('trên điện thoại, nút chính của buổi phỏng vấn luôn nằm trong màn hình', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await login(page)
  await page.getByRole('link', { name: 'Luyện tập' }).click()
  await expect(page.getByRole('button', { name: 'Vào phòng phỏng vấn' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Vào phòng phỏng vấn' }).click()
  await expect(page.getByRole('button', { name: 'Nộp câu trả lời' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Bỏ qua' }).click()
  await expect(page.getByRole('button', { name: 'Câu tiếp theo' })).toBeInViewport({ ratio: 1 })

  // Rời đi giữa chừng thì trang đầu có lối quay lại.
  await page.goto('/')
  await page.getByRole('link', { name: 'Làm tiếp' }).click()
  await expect(page.getByText(/^Câu 2 trên/)).toBeVisible()
})

test('web vừa được cập nhật, trang đang mở từ trước vẫn đi tiếp được', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('ga kiến thức')).toBeVisible()
  // Bản cũ đòi một file không còn trên máy chủ, như khi vừa build lại. Tải lại trang thì có tên file mới.
  let missing = true
  await page.route('**/views/PracticeView.vue*', (route) => (missing ? ((missing = false), route.abort()) : route.continue()))
  await page.getByRole('link', { name: 'Luyện tập' }).click()
  await expect(page.getByRole('button', { name: 'Vào phòng phỏng vấn' })).toBeVisible()
  expect(missing).toBe(false)
})
