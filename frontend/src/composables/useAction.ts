import { ref } from 'vue'
import { ApiError } from '@/api'
import { errorText } from '@/format'

/** Chạy một thao tác: chặn bấm hai lần, gom lỗi chung và lỗi theo từng ô nhập. */
export function useAction() {
  const busy = ref(false)
  const error = ref('')
  const fieldErrors = ref<Record<string, string[]>>({})

  async function act(work: () => Promise<unknown>): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    error.value = ''
    fieldErrors.value = {}
    try {
      await work()
      return true
    } catch (e) {
      error.value = errorText(e)
      if (e instanceof ApiError) fieldErrors.value = e.errors
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, error, fieldErrors, act }
}
