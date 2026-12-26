import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/api'
import type { InterviewSession, Stats } from '@/types'
import ProgressView from '@/views/ProgressView.vue'

const stats: Stats = { sessions_count: 11, recent_average: 6.5, recent: [], topics: [{ topic: 'API', average: 4, total: 3 }], weak_count: 2, due_count: 7, activity: { streak: 3, practiced_today: true, days: [] } }
const item = (id: number) => ({ id, title: 'Vue', level: 2, level_label: 'Fresher', status: 'completed', average_score: 7, created_at: '2026-12-01T00:00:00Z' }) as InterviewSession
async function open() {
  vi.spyOn(api, 'stats').mockResolvedValue(stats)
  vi.spyOn(api, 'lessons').mockResolvedValue([])
  const sessions = vi.spyOn(api, 'sessions').mockImplementation(async (page = 1) => ({ data: page === 1 ? Array.from({ length: 10 }, (_, i) => item(i + 1)) : [item(11)], meta: { last_page: 2, total: 11 } }))
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<i />' } }, { path: '/phong/:id', name: 'session', component: { template: '<i />' } }, { path: '/:rest(.*)*', component: { template: '<i />' } }] })
  const w = mount(ProgressView, { global: { plugins: [router] } })
  await flushPromises()
  const press = async (text: string) => {
    await w.findAll('button').find((b) => b.text().startsWith(text))!.trigger('click')
    await flushPromises()
  }
  return { w, router, sessions, press }
}
beforeEach(() => localStorage.clear())
afterEach(() => void vi.restoreAllMocks())

it('xoá buổi phải xác nhận, xoá hết trang cuối thì lùi về trang trước', async () => {
  const remove = vi.spyOn(api, 'deleteSession').mockResolvedValue(undefined)
  const { sessions, press } = await open()
  await press('Cũ hơn')
  await press('Xoá')
  expect(remove).not.toHaveBeenCalled()
  await press('Xoá hẳn')
  expect(remove).toHaveBeenCalledWith(11)
  expect(sessions).toHaveBeenLastCalledWith(1)
})

it('ôn tập theo cấp độ hay luyện', async () => {
  localStorage.setItem('choice', JSON.stringify({ level: 3 }))
  const create = vi.spyOn(api, 'createSession').mockResolvedValue({ id: 20 } as InterviewSession)
  const { router, press } = await open()
  await press('Ôn 5 câu đến hạn')
  expect(create).toHaveBeenCalledWith({ source: 'review', level: 3, question_count: 5 })
  expect(router.currentRoute.value.path).toBe('/phong/20')
})
