import { mount } from '@vue/test-utils'
import { beforeEach, expect, it } from 'vitest'
import LessonDeep from '@/components/LessonDeep.vue'
import type { DeepLesson } from '@/types'

const deep: DeepLesson = {
  goal: 'Mục tiêu', completed: false, quiz: [], terms: [{ term: 'proxy', meaning: 'Lớp đứng giữa' }],
  parts: [{ title: 'Phần một', text: 'Nội dung một' }],
  case: { title: 'Web chậm', situation: 'Khách kêu chậm.', steps: ['Đo trước', 'Sửa sau'] },
  task: { title: 'Viết giỏ hàng', text: 'Có thêm và xoá món.', checks: ['Có test', 'Không âm số lượng'] },
  questions: [{ question: 'Vì sao?', answer: 'Vì thế này.' }],
}
const open = (level: 'junior' | 'middle' = 'junior') => mount(LessonDeep, { props: { deep, lesson: 'oop', level } })
const press = (w: ReturnType<typeof open>, text: string) => w.findAll('button').find((b) => b.text() === text)!.trigger('click')

beforeEach(() => localStorage.clear())

it('giấu cách xử lý và đáp án mẫu cho tới khi người học tự nghĩ xong', async () => {
  const w = open()
  expect(w.text()).not.toContain('Đo trước')
  expect(w.text()).not.toContain('Vì thế này.')
  await press(w, 'Mình đã nghĩ xong, xem cách xử lý')
  await press(w, 'Xem đáp án mẫu')
  expect(w.text()).toContain('Đo trước')
  expect(w.text()).toContain('Vì thế này.')
})

it('nhớ tiêu chí đã đạt của việc tự làm, riêng từng mức', async () => {
  const w = open()
  const [first, second] = w.findAll('input[type=checkbox]')
  await first!.setValue(true)
  expect(w.find('[role=status]').exists()).toBe(false)
  await second!.setValue(true)
  expect(w.find('[role=status]').text()).toContain('Đạt đủ tiêu chí')

  const again = open()
  expect(again.findAll<HTMLInputElement>('input[type=checkbox]').map((i) => i.element.checked)).toEqual([true, true])
  expect(open('middle').findAll<HTMLInputElement>('input[type=checkbox]').some((i) => i.element.checked)).toBe(false)
})

it('dữ liệu lưu bị hỏng thì vẫn mở được bài', () => {
  localStorage.setItem('viec', '{"oop.junior":"hỏng"}')
  expect(open().text()).toContain('Viết giỏ hàng')
})
