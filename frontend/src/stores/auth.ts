import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, ApiError } from '@/api'
import { clearAllDrafts } from '@/composables/useDraft'
import type { User } from '@/types'

export const useAuth = defineStore('auth', () => {
  const user = ref<User | null>(null)
  let checked: Promise<void> | null = null

  /** Hỏi máy chủ một lần khi mở trang xem phiên đăng nhập còn không. */
  function check() {
    checked ??= api.me().then(
      (u) => void (user.value = u),
      (e) => {
        if (!(e instanceof ApiError && e.status === 401)) checked = null
      },
    )
    return checked
  }

  async function login(form: { email: string; password: string }) {
    user.value = await api.login(form)
  }
  async function register(form: { name: string; email: string; password: string; password_confirmation: string }) {
    user.value = await api.register(form)
  }
  async function logout() {
    await api.logout()
    forget()
  }

  /** Phiên hết hạn giữa chừng: giữ bài nháp để đăng nhập lại viết tiếp. */
  const expire = () => void (user.value = null)
  function forget() {
    clearAllDrafts()
    user.value = null
  }

  return { user, expire, forget, check, login, register, logout }
})
