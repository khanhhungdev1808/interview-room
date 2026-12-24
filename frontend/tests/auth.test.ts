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
