import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api, ApiError } from '@/api'
import { useAuth } from '@/stores/auth'
import AccountView from '@/views/AccountView.vue'

async function open() {
  useAuth().user = { id: 1, name: 'Tên cũ', email: 'a@example.com', is_admin: false }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<i />' } }, { path: '/tai-khoan', component: { template: '<i />' } }] })
  await router.push('/tai-khoan')
  return { w: mount(AccountView, { global: { plugins: [router] } }), router }
}
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => void vi.restoreAllMocks())

it('đổi tên và mật khẩu, sai mật khẩu cũ thì báo ngay tại ô đó', async () => {
  vi.spyOn(api, 'updateProfile').mockResolvedValue({ id: 1, name: 'Tên mới', email: 'a@example.com', is_admin: false })
  const change = vi.spyOn(api, 'changePassword').mockRejectedValueOnce(new ApiError('Sai rồi.', 422, { current_password: ['Mật khẩu hiện tại không đúng.'] })).mockResolvedValue(undefined)
  const { w } = await open()
  const [name, password] = w.findAll('form')
  await name!.trigger('submit')
  await flushPromises()
  expect(useAuth().user!.name).toBe('Tên mới')

  await password!.find('[name=current_password]').setValue('sai')
  await password!.trigger('submit')
  await flushPromises()
  expect(password!.text()).toContain('Mật khẩu hiện tại không đúng.')
  await password!.trigger('submit')
  await flushPromises()
  expect(change).toHaveBeenCalledTimes(2)
  expect(password!.text()).toContain('Đã đổi.')
  expect((password!.find('[name=current_password]').element as HTMLInputElement).value).toBe('')
})

it('xoá tài khoản phải xác nhận và nhập mật khẩu, xong thì dọn sạch bài nháp', async () => {
  localStorage.setItem('draft:jd', 'tin tuyển dụng')
  const remove = vi.spyOn(api, 'deleteAccount').mockResolvedValue(undefined)
  const { w, router } = await open()
  const button = () => w.findAll('button').find((b) => b.text().toLowerCase().includes('xoá'))!
  await button().trigger('click')
  expect(remove).not.toHaveBeenCalled()
  const form = w.findAll('form').at(-1)!
  await form.find('input[type=password]').setValue('mat-khau')
  await form.trigger('submit')
  await flushPromises()
  expect(remove).toHaveBeenCalledWith('mat-khau')
  expect(useAuth().user).toBeNull()
  expect(localStorage.getItem('draft:jd')).toBeNull()
  expect(router.currentRoute.value.path).toBe('/')
})
