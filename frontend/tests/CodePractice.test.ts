import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from '@/api'
import CodePractice from '@/components/CodePractice.vue'
import * as runner from '@/code/run'
import { useAuth } from '@/stores/auth'
import type { Lesson } from '@/types'

vi.mock('@/code/editor', () => { throw new Error('dùng ô thường') })
const task = (id: string) => ({ id, title: `Bài ${id}`, text: 'Cộng hai số', fn: 'add', starter: 'function add() {}', hints: ['Dùng +'], solution: 'x', why: 'Vì thế', tests: [{ args: [1, 2], expected: 3 }], code: null as string | null, solved: false })
const lesson = (...tasks: ReturnType<typeof task>[]) => ({ slug: 'bai', tasks }) as unknown as Lesson
const open = async (l: Lesson) => {
  const w = mount(CodePractice, { props: { lesson: l } })
  await flushPromises()
  return w
}
const written = (w: Awaited<ReturnType<typeof open>>) => (w.find('textarea').element as HTMLTextAreaElement).value

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
afterEach(() => void vi.restoreAllMocks())

it('code viết dở còn nguyên khi rời trang rồi quay lại, mỗi bài một bản', async () => {
  const w = await open(lesson(task('a'), task('b')))
  await w.find('textarea').setValue('function add(a, b) { return a')
  w.unmount()
  const again = await open(lesson(task('a'), task('b')))
  expect(written(again)).toBe('function add(a, b) { return a')
  await again.findAll('.tabs button')[1]!.trigger('click')
  await flushPromises()
  expect(written(again)).toBe('function add() {}')
})

it('đã lưu lên máy chủ thì bỏ bản nháp, để máy khác sửa rồi quay lại vẫn thấy bản mới', async () => {
  useAuth().user = { id: 1, name: 'A', email: 'a@example.com', is_admin: false }
  const save = vi.spyOn(api, 'practice').mockResolvedValue(undefined)
  vi.spyOn(runner, 'runTask').mockResolvedValue({ results: [{ state: 'pass' }] })
  const w = await open(lesson(task('a')))
  await w.find('textarea').setValue('function add(a, b) { return a + b }')
  await w.find('button.go').trigger('click')
  await flushPromises()
  expect(save).toHaveBeenCalledWith('bai', 'a', { code: 'function add(a, b) { return a + b }', solved: true })
  expect(Object.keys(localStorage).filter((k) => k.startsWith('draft:'))).toEqual([])
  expect(w.text()).toContain('Đạt hết 1 test')
})

it('trình duyệt chặn Worker thì báo lỗi, không kẹt ở "Đang chạy"', async () => {
  vi.stubGlobal('Worker', class { constructor() { throw new Error('bị chặn') } })
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }))
  const w = await open(lesson(task('a')))
  await w.find('button.go').trigger('click')
  await flushPromises()
  expect(w.find('button.go').text()).toBe('Chạy')
  expect(w.find('.results').text()).toContain('không chạy được code')
  vi.unstubAllGlobals()
})

it('đổi sang bài học khác thì nháp của bài trước vẫn còn', async () => {
  const w = await open(lesson(task('a')))
  await w.find('textarea').setValue('nháp bài a')
  await w.setProps({ lesson: { slug: 'khac', tasks: [task('c')] } as unknown as Lesson })
  await flushPromises()
  expect(written(w)).toBe('function add() {}')
  await w.setProps({ lesson: lesson(task('a')) })
  await flushPromises()
  expect(written(w)).toBe('nháp bài a')
})
