import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/api'
import type { Answer, InterviewSession, SessionQuestion } from '@/types'
import SessionView from '@/views/SessionView.vue'

const graded = (score = 7): Answer => ({ content: 'Bài đã nộp', status: 'graded', duration_seconds: 30, score, feedback: null, graded_by: 'claude', revisions: [], follow_up: null })
const question = (id: number, answer: Answer | null = null): SessionQuestion => ({ id, position: id, topic: `Chủ đề ${id}`, content: `Câu hỏi ${id}?`, hint: null, key_points: ['Ý một'], lesson: null, answer })
const session = (questions: SessionQuestion[], extra: Partial<InterviewSession> = {}): InterviewSession => ({
  id: 5, title: 'Vue', level_label: 'Fresher', status: 'in_progress', question_count: questions.length, average_score: null, language: 'vi', seconds_per_question: null,
  summary: null, summary_status: null, share_token: null, created_at: '2026-12-01T00:00:00Z', completed_at: null, questions, ...extra,
})

async function open(data: InterviewSession) {
  vi.spyOn(api, 'session').mockImplementation(async () => structuredClone(data))
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:rest(.*)*', component: { template: '<i />' } }] })
  const w = mount(SessionView, { props: { id: 5 }, global: { plugins: [router] } })
  await flushPromises()
  return w
}
type View = Awaited<ReturnType<typeof open>>
const press = async (w: View, text: string) => {
  const button = w.findAll('button').find((b) => b.text().startsWith(text))
  if (!button) throw new Error(`Không có nút "${text}". Đang có: ${w.findAll('button').map((b) => b.text()).join(' | ')}`)
  await button.trigger('click')
  await flushPromises()
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.useFakeTimers()
  vi.stubGlobal('scrollTo', () => {})
  vi.spyOn(api, 'glossary').mockRejectedValue(new Error('không cần'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('đang sửa bài đã chấm mà đổi ý thì giữ nguyên điểm cũ', async () => {
  const skip = vi.spyOn(api, 'skip')
  const w = await open(session([question(1, graded()), question(2, graded())]))
  await press(w, 'Sửa và nộp lại')
  expect(w.findAll('button').some((b) => b.text() === 'Bỏ qua')).toBe(false)

  await press(w, 'Thôi, giữ kết quả cũ')
  expect(w.text()).toContain('7/10')
  expect(skip).not.toHaveBeenCalled()
})

it('hết giờ lúc đang sửa mà ô trống thì cũng không xoá điểm cũ', async () => {
  const skip = vi.spyOn(api, 'skip')
  const w = await open(session([question(1, graded())], { seconds_per_question: 60 }))
  await press(w, 'Sửa và nộp lại')
  await w.find('textarea').setValue('')
  await vi.advanceTimersByTimeAsync(61_000)
  await flushPromises()
  expect(skip).not.toHaveBeenCalled()
  expect(w.text()).toContain('7/10')
})

it('câu chưa trả lời thì vẫn bỏ qua được', async () => {
  const skip = vi.spyOn(api, 'skip').mockResolvedValue(question(1, { ...graded(0), status: 'skipped', content: null }))
  const w = await open(session([question(1)]))
  await press(w, 'Bỏ qua')
  expect(skip).toHaveBeenCalledOnce()
  expect(w.text()).toContain('Bạn đã bỏ qua câu này')
})
