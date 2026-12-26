import { beforeEach, expect, it, vi } from 'vitest'

/** Giả lập môi trường artifact: database trong bộ nhớ và AI trả lời theo kịch bản. */
function setup(docs: Record<string, unknown> = {}, ai?: (prompt: string) => object) {
  const written: Record<string, unknown> = {}
  const collection = (path: string) => ({
    doc: (id: string) => ({ set: async (v: unknown) => void (written[`${path}/${id}`] = v), delete: async () => void delete written[`${path}/${id}`] }),
    get: async () => ({ docs: path.includes('/lists/') ? [] : Object.entries(docs).map(([id, v]) => ({ id, data: () => Object.freeze(v) })) }),
  })
  vi.stubGlobal('claude', {
    use: async (name: string) =>
      ({ db: { collection }, user: { id: async () => 'u1' }, sample: ai && (async (p: string) => ({ text: '```json\n' + JSON.stringify(ai(p)) + '\n```' })) })[name] ?? null,
  })
  return written
}
const load = async () => (await import('@/artifact/api')).api
beforeEach(() => {
  vi.resetModules()
  vi.unstubAllGlobals()
})
const old = (at: number, scores: number[]) => ({ at, name: 'Vue', level: 2, score: scores.reduce((a, b) => a + b) / scores.length, items: scores.map((score, i) => ({ t: 'Reactivity', q: `Câu cũ ${i}`, p: ['ý'], a: score ? 'đã trả lời' : '', score, verdict: 'Ổn', missing: ['thiếu'], wrong: [], model: 'mẫu' })) })

it('đọc được lịch sử lưu từ phiên bản trước', async () => {
  const at = Date.now() - 2 * 86_400_000
  setup({ [at]: old(at, [4, 0, 9]) })
  const api = await load()
  const session = await api.session(at)
  expect(session.status).toBe('completed')
  expect(session.questions!.map((q) => q.answer!.status)).toEqual(['graded', 'skipped', 'graded'])
  expect(session.questions![0]!.answer!.feedback).toMatchObject({ verdict: 'Ổn', missing: ['thiếu'], model_answer: 'mẫu' })
  // Hai câu yếu đến hạn sau 1 ngày, câu 9 điểm phải chờ 7 ngày.
  expect(await api.stats()).toMatchObject({ sessions_count: 1, weak_count: 2, due_count: 2 })
})

it('đi hết một buổi có AI chấm, sửa và nộp lại, rồi lưu', async () => {
  const written = setup({}, (p) =>
    p.includes('"overview"') ? { overview: 'Tốt', strengths: [], priorities: [{ topic: 'A', action: 'Làm B' }] }
    : { score: 14, verdict: 'v', good: [], missing: [], wrong: [], annotations: [{ quote: 'dùng ref', kind: 'good', comment: '', fix: '' }, { quote: 'bịa', kind: 'wrong' }] })
  const api = await load()
  const { id } = await api.createSession({ source: 'bank', track: 'vue', level: 2, question_count: 3 })
  expect((await api.answer(id, 1, { content: 'mình dùng ref', duration_seconds: 5 })).answer!.status).toBe('grading')
  await expect(api.answer(id, 1, { content: 'x', duration_seconds: 1 })).rejects.toThrow('đang được chấm')
  await vi.waitFor(async () => expect((await api.session(id)).questions![0]!.answer!.status).toBe('graded'))
  const graded = (await api.session(id)).questions![0]!.answer!
  expect(graded.score).toBe(10)
  expect(graded.feedback!.annotations).toHaveLength(1)

  await api.answer(id, 1, { content: 'dùng ref lần hai', duration_seconds: 5 })
  await vi.waitFor(async () => expect((await api.session(id)).questions![0]!.answer!.revisions).toEqual([{ attempt: 1, content: 'mình dùng ref', score: 10 }]))
  await expect(api.complete(id)).rejects.toThrow('Còn câu')
  await api.skip(id, 2, 1)
  await api.skip(id, 3, 1)
  await vi.waitFor(async () => expect((await api.complete(id)).average_score).toBe(3.3))
  await vi.waitFor(() => expect(written[`data/users/u1/${id}`]).toMatchObject({ status: 'completed', summaryStatus: 'done' }))
})

it('không có AI hay database vẫn luyện được, điểm ghi là ước lượng', async () => {
  vi.stubGlobal('claude', undefined)
  const api = await load()
  expect((await api.catalog()).ai_enabled).toBe(false)
  const { id } = await api.createSession({ source: 'bank', track: 'sql', level: 1, question_count: 3 })
  await api.answer(id, 1, { content: 'INNER JOIN', duration_seconds: 5 })
  await vi.waitFor(async () => expect((await api.session(id)).questions![0]!.answer!.graded_by).toBe('offline'))
})

it('học xong một bài thì lưu tiến độ', async () => {
  const written = setup()
  const api = await load()
  const wrong = await api.quiz('kafka', [9, 9, 9])
  expect(wrong.passed).toBe(false)
  expect((await api.quiz('kafka', wrong.results.map((r) => r.answer))).passed).toBe(true)
  expect((await api.lesson('kafka')).completed).toBe(true)
  expect(Object.keys(written)).toEqual(['data/users/u1/lists/learn/kafka'])
})

it('trợ giảng trả lời, nhớ câu trước và lưu lại', async () => {
  const prompts: string[] = []
  const written = setup({}, (p) => (prompts.push(p), { short: 'Là dấu trang.', detail: 'Kỹ hơn', example: 'Đọc truyện', next: ['Hỏi tiếp?'] }))
  const api = await load()
  const { id, status } = await api.explain({ lesson: 'kafka', passage: 'Offset', question: 'Nghĩa là gì?' })
  expect(status).toBe('pending')
  await vi.waitFor(async () => expect((await api.explanation(id)).answer?.short).toBe('Là dấu trang.'))
  await api.explain({ lesson: 'kafka', question: 'Cho ví dụ khác' })
  await vi.waitFor(() => expect(prompts).toHaveLength(2))
  expect(prompts[0]).toContain('trợ giảng')
  expect(prompts[1]).toContain('Là dấu trang.')
  expect(await api.explanations('kafka')).toHaveLength(2)
  expect(Object.keys(written)[0]).toBe(`data/users/u1/lists/asks/${id}`)
})

it('câu trong ngân hàng dẫn về đúng bài, kể cả khi ôn lại', async () => {
  setup()
  const api = await load()
  const { questions } = await api.createSession({ source: 'bank', track: 'sql', level: 2, question_count: 8 })
  expect(questions!.every((q) => q.lesson)).toBe(true)
  expect((await api.lesson('kafka')).before[0]).toMatchObject({ slug: 'message-queue' })
})

it('nhận xét cả buổi lỗi thì viết lại được', async () => {
  let broken = true
  setup({}, (p) => {
    if (!p.includes('"overview"')) return { score: 8, verdict: 'v', good: [], missing: [], wrong: [], annotations: [] }
    if (broken) throw new Error('quá tải')
    return { overview: 'Tốt', strengths: [], priorities: [] }
  })
  const api = await load()
  const { id } = await api.createSession({ source: 'bank', track: 'vue', level: 2, question_count: 3 })
  await api.answer(id, 1, { content: 'ref', duration_seconds: 5 })
  await vi.waitFor(async () => expect((await api.session(id)).questions![0]!.answer!.status).toBe('graded'))
  await api.skip(id, 2, 1)
  await api.skip(id, 3, 1)
  await api.complete(id)
  await vi.waitFor(async () => expect((await api.session(id)).summary_status).toBe('failed'), 5000)
  broken = false
  expect((await api.retrySummary(id)).summary_status).toBe('pending')
  await vi.waitFor(async () => expect((await api.session(id)).summary?.overview).toBe('Tốt'))
})
