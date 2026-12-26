import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/api'
import { router } from '@/router'
import { useAuth } from '@/stores/auth'
import AuthView from '@/views/AuthView.vue'
import ResetPasswordView from '@/views/ResetPasswordView.vue'

const user = (is_admin = false) => ({ id: 1, name: 'A', email: 'a@example.com', is_admin })
beforeEach(() => {
  setActivePinia(createPinia())
  vi.stubGlobal('scrollTo', () => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('trang riêng tư đưa khách về đăng nhập, trang quản trị không cho người thường vào', async () => {
  vi.spyOn(api, 'me').mockRejectedValue(new ApiError('', 401))
  await router.push('/tien-bo')
  expect(router.currentRoute.value).toMatchObject({ name: 'login', query: { tiep: '/tien-bo' } })

  useAuth().user = user()
  await router.push('/quan-tri')
  expect(router.currentRoute.value.name).toBe('map')
  useAuth().user = user(true)
  await router.push('/quan-tri')
  expect(router.currentRoute.value.name).toBe('admin')
})

it.each([['/tien-bo', '/tien-bo'], ['//xau.example', '/'], ['/\\xau.example', '/'], ['https://xau.example', '/'], ['javascript:alert(1)', '/']])('đăng nhập xong với tiep=%s thì tới %s', async (next, arrived) => {
  vi.spyOn(api, 'me').mockRejectedValue(new ApiError('', 401))
  vi.spyOn(api, 'login').mockResolvedValue(user())
  await router.push({ name: 'login', query: { tiep: next } })
  const w = mount(AuthView, { global: { plugins: [router] } })
  await w.find('form').trigger('submit')
  await flushPromises()
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe(arrived))
})

it('đặt lại mật khẩu bằng link trong email rồi về trang đăng nhập', async () => {
  vi.spyOn(api, 'me').mockRejectedValue(new ApiError('', 401))
  const reset = vi.spyOn(api, 'resetPassword').mockResolvedValue(undefined)
  await router.push('/dat-lai-mat-khau#token=abc&email=a%2Bb%40example.com')
  const w = mount(ResetPasswordView, { global: { plugins: [router] } })
  await w.find('[name=password]').setValue('mat-khau-moi')
  await w.find('[name=password_confirmation]').setValue('mat-khau-moi')
  await w.find('form').trigger('submit')
  await flushPromises()
  expect(reset).toHaveBeenCalledWith({ token: 'abc', email: 'a+b@example.com', password: 'mat-khau-moi', password_confirmation: 'mat-khau-moi' })
  await vi.waitFor(() => expect(router.currentRoute.value).toMatchObject({ name: 'login', query: { moi: '1' } }))

  await router.push('/dat-lai-mat-khau')
  expect(mount(ResetPasswordView, { global: { plugins: [router] } }).text()).toContain('Link không đầy đủ')
})

it('máy chủ tạm mất kết nối thì không bắt người đã đăng nhập phải đăng nhập lại', async () => {
  const me = vi.spyOn(api, 'me').mockRejectedValue(new ApiError('Không kết nối được máy chủ.', 0))
  await router.push('/luyen')
  await router.push('/tien-bo')
  expect(router.currentRoute.value.name).toBe('progress')

  me.mockResolvedValue(user())
  await router.push('/tai-khoan')
  expect(useAuth().user?.id).toBe(1)
  expect(router.currentRoute.value.name).toBe('account')
})
