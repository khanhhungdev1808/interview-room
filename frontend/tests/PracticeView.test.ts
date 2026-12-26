import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api, ApiError } from '@/api'
import { useAuth } from '@/stores/auth'
import PracticeView from '@/views/PracticeView.vue'

const catalog = {
  tracks: [{ value: 'vue', label: 'Vue', questions: [{ topic: 'Reactivity', content: 'ref là gì?', content_en: null }] }, { value: 'sql', label: 'SQL', questions: [] }],
  levels: [{ value: 1, label: 'Thực tập' }, { value: 2, label: 'Fresher' }], ai_enabled: true,
}
async function open(path = '/luyen', loggedIn = true) {
  vi.spyOn(api, 'catalog').mockResolvedValue(structuredClone(catalog) as never)
  const page = { template: '<i />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/luyen', component: page }, { path: '/dang-ky', name: 'register', component: page }, { path: '/phong/:id', name: 'session', component: page }] })
  await router.push(path)
  if (loggedIn) useAuth().user = { id: 1, name: 'A', email: 'a@example.com', is_admin: false }
  const w = mount(PracticeView, { global: { plugins: [router] } })
  await flushPromises()
  return { w, router }
}
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => void vi.restoreAllMocks())

it('bắt đầu buổi với đúng lựa chọn, mảng lấy theo bài học vừa bấm sang', async () => {
  const create = vi.spyOn(api, 'createSession').mockResolvedValue({ id: 9 } as never)
  const { w, router } = await open('/luyen?mang=sql')
  await w.find('form.setup').trigger('submit')
  await flushPromises()
  expect(create).toHaveBeenCalledWith({ source: 'bank', track: 'sql', level: 2, question_count: 5, language: 'vi', seconds_per_question: null })
  expect(router.currentRoute.value.path).toBe('/phong/9')
})

it('khách bấm bắt đầu thì được đưa đi đăng ký, xong quay lại đúng chỗ', async () => {
  const { w, router } = await open('/luyen?mang=sql', false)
  await w.find('form.setup').trigger('submit')
  await flushPromises()
  expect(router.currentRoute.value.name).toBe('register')
  expect(router.currentRoute.value.query.tiep).toBe('/luyen?mang=sql')
})

it('lỗi của khung tin tuyển dụng hiện ngay trong khung đó, và không mất chữ đã dán', async () => {
  vi.spyOn(api, 'createSession').mockRejectedValue(new ApiError('Tin tuyển dụng phải có ít nhất 30 ký tự.', 422))
  const { w } = await open()
  const [bank, text] = w.findAll('form')
  await text!.find('[name=job_description]').setValue('Ngắn quá')
  await text!.trigger('submit')
  await flushPromises()
  expect(text!.find('[role=alert]').text()).toContain('30 ký tự')
  expect(bank!.find('[role=alert]').exists()).toBe(false)
  expect(localStorage.getItem('draft:jd')).toBe('Ngắn quá')
})

it('gửi tin tuyển dụng xong vẫn giữ nháp, phòng khi AI soạn lỗi', async () => {
  vi.spyOn(api, 'createSession').mockResolvedValue({ id: 9 } as never)
  const { w } = await open()
  const jd = 'Cần biết Laravel, Vue 3 và MySQL, từng làm REST API'
  await w.find('[name=job_description]').setValue(jd)
  await w.findAll('form')[1]!.trigger('submit')
  await flushPromises()
  expect(localStorage.getItem('draft:jd')).toBe(jd)
})
