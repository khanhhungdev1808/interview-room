import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AnswerForm from '@/components/AnswerForm.vue'

const question = { id: 7, position: 1, topic: 'API', content: 'REST là gì?', hint: 'Tài nguyên', answer: null }
const render = (limit: number | null = null) => mount(AnswerForm, { props: { question, busy: false, error: '', language: 'vi' as const, limit } })
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => void vi.useRealTimers())

it('không nộp bài trống', async () => {
  const w = render()
  await w.find('form').trigger('submit')
  expect(w.emitted('submit')).toBeUndefined()
  expect(w.find('[role=alert]').text()).toContain('vài ý')
})

it('nộp nội dung đã cắt khoảng trắng và giữ nháp sau khi tải lại', async () => {
  const w = render()
  await w.find('textarea').setValue('  Kiến trúc API  ')
  await w.find('form').trigger('submit')
  expect(w.emitted('submit')![0]![0]).toBe('Kiến trúc API')
  w.unmount()
  expect((render().find('textarea').element as HTMLTextAreaElement).value).toBe('  Kiến trúc API  ')
})

it('hết giờ thì tự nộp phần đã viết, chưa viết gì thì tính là bỏ qua', async () => {
  const written = render(60)
  await written.find('textarea').setValue('Đang viết dở')
  await vi.advanceTimersByTimeAsync(61_000)
  expect(written.emitted('submit')).toEqual([['Đang viết dở', 60]])
  written.unmount()

  localStorage.clear()
  const empty = render(60)
  await vi.advanceTimersByTimeAsync(61_000)
  expect(empty.emitted('skip')).toHaveLength(1)
  expect(empty.emitted('submit')).toBeUndefined()
})

it('tải lại trang không được thêm giờ', async () => {
  const first = render(60)
  await vi.advanceTimersByTimeAsync(40_000)
  first.unmount()
  const second = render(60)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(second.find('[role=timer]').text()).toBe('Còn 0:19')
})
