import { computed, onScopeDispose, ref } from 'vue'

/**
 * Đồng hồ của một câu hỏi. Mốc bắt đầu nằm trong sessionStorage,
 * nên tải lại trang không được thêm giờ.
 */
export function useStopwatch(key: string, limit: number | null, onTimeout: () => void) {
  let startedAt = Date.now()
  try {
    startedAt = Number(sessionStorage.getItem(key)) || startedAt
    sessionStorage.setItem(key, String(startedAt))
  } catch {
    /* Không có sessionStorage thì đồng hồ chạy lại từ đầu khi tải lại trang. */
  }

  const now = ref(Date.now())
  const elapsed = computed(() => Math.max(0, Math.round((now.value - startedAt) / 1000)))
  const remaining = computed(() => (limit === null ? null : Math.max(0, limit - elapsed.value)))

  const timer = setInterval(() => {
    now.value = Date.now()
    if (remaining.value === 0) {
      clearInterval(timer)
      onTimeout()
    }
  }, 500)
  onScopeDispose(() => clearInterval(timer))

  /** Xoá mốc bắt đầu khi câu đã nộp, để lần trả lời lại được tính giờ mới. */
  function reset() {
    try {
      sessionStorage.removeItem(key)
    } catch {
      /* Không có gì để xoá. */
    }
  }

  return { elapsed, remaining, reset }
}
