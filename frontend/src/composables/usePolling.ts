import { onScopeDispose, watch } from 'vue'

/**
 * Gọi lại `load` mỗi `interval` ms chừng nào `active` còn đúng.
 * Lần sau chỉ hẹn khi lần trước đã xong, nên request không bao giờ chồng nhau.
 */
export function usePolling(active: () => boolean, load: () => Promise<unknown>, interval = 1500) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let run = 0

  const stop = () => {
    run++
    clearTimeout(timer)
  }
  const schedule = (id: number) => {
    timer = setTimeout(async () => {
      await load().catch(() => {}) // Mất mạng tạm thời thì lần sau thử lại.
      if (id === run) schedule(id)
    }, interval)
  }

  watch(active, (on) => {
    stop()
    if (on) schedule(run)
  }, { immediate: true, flush: 'sync' })
  onScopeDispose(stop)
}
