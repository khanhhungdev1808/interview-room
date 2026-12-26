import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/api'
import TutorPanel from '@/components/TutorPanel.vue'
import { askTutor, closeHelp } from '@/help'
import { useAuth } from '@/stores/auth'
import type { Explanation } from '@/types'

const asked = (id: number, extra: Partial<Explanation> = {}): Explanation => ({ id, lesson: 'vue', passage: null, question: `Câu ${id}`, status: 'pending', answer: null, ...extra })
async function open({ ai = true, user = true, history = [] as Explanation[] } = {}) {
  vi.spyOn(api, 'catalog').mockResolvedValue({ tracks: [], levels: [], ai_enabled: ai })
  vi.spyOn(api, 'explanations').mockResolvedValue(history)
  vi.spyOn(api, 'glossary').mockRejectedValue(new Error('không cần'))
  if (user) useAuth().user = { id: 1, name: 'A', email: 'a@example.com', is_admin: false }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<i />' } }, { path: '/dang-nhap', name: 'login', component: { template: '<i />' } }] })
  const w = mount(TutorPanel, { global: { plugins: [router] } })
  askTutor({ lesson: 'vue', passage: 'dependency tracking', about: 'Đoạn bạn bôi đen' })
  await flushPromises()
  return w
}
beforeEach(() => {
  setActivePinia(createPinia())
  vi.useFakeTimers()
  Element.prototype.scrollTo ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  closeHelp()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('hỏi bằng câu gợi ý, chờ trả lời, rồi gợi ý đổi theo câu trả lời', async () => {
  const w = await open({ history: [asked(1, { status: 'done', answer: { short: 'Cũ', detail: '', example: '', next: ['Gợi ý cũ?'] } })] })
  expect(w.find('summary').text()).toContain('1 câu bạn đã hỏi')
  expect(w.findAll('.ideas button').map((b) => b.text())[0]).toBe('“dependency tracking” là gì?')

  const explain = vi.spyOn(api, 'explain').mockResolvedValue(asked(2))
  await w.find('.ideas button').trigger('click')
  await flushPromises()
  expect(explain).toHaveBeenCalledWith({ lesson: 'vue', passage: 'dependency tracking', question: '“dependency tracking” là gì?' })
  expect(w.text()).toContain('Đang nghĩ cách giải thích')
  expect(w.find('.ideas').exists()).toBe(false)

  vi.spyOn(api, 'explanation').mockResolvedValue(asked(2, { status: 'done', answer: { short: 'Vue nhớ ai dùng gì.', detail: '', example: '', next: ['Còn watch thì sao?'] } }))
  await vi.advanceTimersByTimeAsync(2000)
  expect(w.text()).toContain('Vue nhớ ai dùng gì.')
  expect(w.findAll('.ideas button').map((b) => b.text())).toEqual(['Còn watch thì sao?'])
})

it('trả lời lỗi thì hỏi lại được', async () => {
  const w = await open()
  const explain = vi.spyOn(api, 'explain').mockResolvedValueOnce(asked(2, { status: 'failed', question: 'Là gì?' })).mockResolvedValue(asked(3))
  await w.find('textarea').setValue('Là gì?')
  await w.find('form').trigger('submit')
  await flushPromises()
  const again = w.findAll('button').find((b) => b.text() === 'Hỏi lại')!
  await again.trigger('click')
  await flushPromises()
  expect(explain).toHaveBeenLastCalledWith({ lesson: 'vue', passage: 'dependency tracking', question: 'Là gì?' })
})

it('khách thì được mời đăng nhập, máy chủ chưa có AI thì nói rõ', async () => {
  const guest = await open({ user: false })
  expect(guest.find('form').exists()).toBe(false)
  expect(guest.text()).toContain('cần đăng nhập')
  guest.unmount()
  closeHelp()
  expect((await open({ ai: false })).text()).toContain('chưa bật AI')
})
