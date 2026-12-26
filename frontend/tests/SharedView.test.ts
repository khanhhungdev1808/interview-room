import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '@/api'
import SharedView from '@/views/SharedView.vue'

const open = async () => {
  const w = mount(SharedView, { props: { token: 'x' }, global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
  await flushPromises()
  return w
}
afterEach(() => void vi.restoreAllMocks())

it('link đã tắt thì nói rõ, còn mất mạng thì cho thử lại', async () => {
  const shared = vi.spyOn(api, 'shared').mockRejectedValue(new ApiError('Không tìm thấy nội dung này.', 404))
  expect((await open()).text()).toContain('không còn được chia sẻ')

  shared.mockRejectedValue(new ApiError('Không kết nối được máy chủ.', 0))
  const w = await open()
  expect(w.text()).not.toContain('không còn được chia sẻ')
  expect(w.text()).toContain('Không kết nối được máy chủ.')
  await w.find('button').trigger('click')
  expect(shared).toHaveBeenCalledTimes(3)
})
