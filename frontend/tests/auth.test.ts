import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '@/api'
import { useAuth } from '@/stores/auth'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  localStorage.setItem('draft:jd', 'tin tuyển dụng riêng')
  localStorage.setItem('choice', '{}')
})

it('đăng xuất thì dọn bài nháp để người dùng chung máy không đọc được', async () => {
  vi.spyOn(api, 'logout').mockResolvedValue(undefined)
  await useAuth().logout()
  expect(localStorage.getItem('draft:jd')).toBeNull()
  expect(localStorage.getItem('choice')).toBe('{}')
})

it('phiên hết hạn giữa chừng thì vẫn giữ bài nháp để viết tiếp', () => {
  useAuth().expire()
  expect(localStorage.getItem('draft:jd')).toBe('tin tuyển dụng riêng')
})

const user = (id: number) => ({ id, name: `Người ${id}`, email: `${id}@example.com`, is_admin: false })

it('người khác đăng nhập trên cùng máy thì không thấy bài nháp của người trước', async () => {
  const auth = useAuth()
  vi.spyOn(api, 'login').mockResolvedValueOnce(user(1)).mockResolvedValueOnce(user(1)).mockResolvedValueOnce(user(2))
  await auth.login({ email: '', password: '' })
  // Khách viết nháp rồi mới đăng nhập, hoặc đúng người cũ quay lại, thì nháp còn nguyên.
  expect(localStorage.getItem('draft:jd')).toBe('tin tuyển dụng riêng')
  auth.expire()
  await auth.login({ email: '', password: '' })
  expect(localStorage.getItem('draft:jd')).toBe('tin tuyển dụng riêng')

  auth.expire()
  await auth.login({ email: '', password: '' })
  expect(localStorage.getItem('draft:jd')).toBeNull()
})
