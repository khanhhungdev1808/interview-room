import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { usePolling } from '@/composables/usePolling'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

it('chỉ gọi lại khi còn đang chờ, và dừng khi component bị huỷ', async () => {
  const active = ref(false)
  const load = vi.fn(async () => {})
  const scope = effectScope()
  scope.run(() => usePolling(() => active.value, load, 100))

  await vi.advanceTimersByTimeAsync(500)
  expect(load).toHaveBeenCalledTimes(0)

  active.value = true
  await vi.advanceTimersByTimeAsync(250)
  expect(load).toHaveBeenCalledTimes(2)

  scope.stop()
  await vi.advanceTimersByTimeAsync(500)
  expect(load).toHaveBeenCalledTimes(2)
})

it('không gửi request chồng nhau và vẫn thử lại sau khi lỗi', async () => {
  let finish = () => {}
  const load = vi.fn(() => new Promise((_, reject) => (finish = () => reject(new Error('mạng')))))
  const scope = effectScope()
  scope.run(() => usePolling(() => true, load, 100))

  await vi.advanceTimersByTimeAsync(1000)
  expect(load).toHaveBeenCalledTimes(1)
  finish()
  await vi.advanceTimersByTimeAsync(100)
  expect(load).toHaveBeenCalledTimes(2)
  scope.stop()
})
