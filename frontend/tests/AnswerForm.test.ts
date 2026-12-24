import { mount } from '@vue/test-utils'
import { beforeEach, expect, it } from 'vitest'
import AnswerForm from '@/components/AnswerForm.vue'

const question = { id: 7, position: 1, topic: 'API', content: 'REST là gì?', hint: 'Tài nguyên', answer: null }
const render = () => mount(AnswerForm, { props: { question, busy: false, error: '' } })
beforeEach(() => localStorage.clear())

it('không nộp bài trống', async () => {
  const w = render()
  await w.find('form').trigger('submit')
  expect(w.emitted('submit')).toBeUndefined()
  expect(w.find('[role=alert]').text()).toContain('vài ý')
})

it('nộp nội dung đã cắt khoảng trắng và giữ nháp sau khi tải lại', async () => {
  const w = render()
  await w.find('textarea').setValue('  Kiến trúc API  ')
  await w.find('form').trigger('submit')
  expect(w.emitted('submit')![0]![0]).toBe('Kiến trúc API')
  w.unmount()
  expect((render().find('textarea').element as HTMLTextAreaElement).value).toBe('  Kiến trúc API  ')
})
