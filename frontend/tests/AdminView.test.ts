import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '@/api'
import type { BankQuestion } from '@/types'
import AdminView from '@/views/AdminView.vue'

const question = (id: number, track: string): BankQuestion => ({ id, track, difficulty: 1, topic: 'T', content: `Câu ${track}`, content_en: null, key_points: ['a', 'b'], is_active: true })
const page = (...data: BankQuestion[]) => ({ data, meta: { last_page: 1, total: data.length } }) as never
const catalog = { tracks: [{ value: 'vue', label: 'Vue', questions: [] }, { value: 'sql', label: 'SQL', questions: [] }], levels: [{ value: 1, label: 'Thực tập' }], ai_enabled: false }
afterEach(() => void vi.restoreAllMocks())

it('đổi bộ lọc lúc đang tải thì vẫn ra đúng kết quả của bộ lọc sau cùng', async () => {
  vi.spyOn(api, 'catalog').mockResolvedValue(catalog as never)
  let first = (_: never) => {}
  vi.spyOn(api, 'bank').mockImplementationOnce(() => new Promise((r) => (first = r))).mockImplementation(async (q) => page(question(2, q.track!)))
  const w = mount(AdminView)
  await flushPromises()
  await w.find('select').setValue('sql')
  first(page(question(1, 'vue')))
  await flushPromises()
  expect(w.text()).toContain('Câu sql')
  expect(w.text()).not.toContain('Câu vue')
})

it('lưu câu hỏi: mỗi dòng thành một ý, bỏ dòng trống', async () => {
  vi.spyOn(api, 'catalog').mockResolvedValue(catalog as never)
  vi.spyOn(api, 'bank').mockResolvedValue(page())
  vi.stubGlobal('scrollTo', () => {})
  const save = vi.spyOn(api, 'saveQuestion').mockResolvedValue(question(1, 'vue'))
  const w = mount(AdminView)
  await flushPromises()
  await w.find('button.go').trigger('click')
  await w.find('[name=topic]').setValue('Reactivity')
  await w.find('[name=content]').setValue('ref là gì?')
  await w.find('[name=points]').setValue(' Ý một \n\nÝ hai\n')
  await w.find('form').trigger('submit')
  await flushPromises()
  expect(save).toHaveBeenCalledWith({ track: 'vue', difficulty: 1, topic: 'Reactivity', content: 'ref là gì?', content_en: null, key_points: ['Ý một', 'Ý hai'], is_active: true })
  vi.unstubAllGlobals()
})
