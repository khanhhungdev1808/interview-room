import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { api } from '@/api'
import LessonQuiz from '@/components/LessonQuiz.vue'
import type { Lesson } from '@/types'

const lesson = { slug: 'kafka', quiz: [{ question: 'A?', options: ['x', 'y'] }, { question: 'B?', options: ['x', 'y'] }] } as Lesson
afterEach(() => vi.restoreAllMocks())

it('chỉ chấm khi đã trả lời hết, và báo xong khi đúng hết', async () => {
  const quiz = vi.spyOn(api, 'quiz').mockResolvedValue({ passed: true, score: 2, results: [0, 1].map((answer) => ({ correct: true, answer, explanation: 'Vì vậy' })) })
  const w = mount(LessonQuiz, { props: { lesson } })
  await w.findAll('input')[0]!.setValue()
  expect(w.find('button').attributes('disabled')).toBeDefined()

  await w.findAll('input')[3]!.setValue()
  await w.find('form').trigger('submit')
  await flushPromises()
  expect(quiz).toHaveBeenCalledWith('kafka', [0, 1], 'basic')
  expect(w.emitted('passed')).toHaveLength(1)
  expect(w.text()).toContain('đáp án đúng')
})

it('trả lời sai thì giữ câu đã đúng, chỉ làm lại câu sai', async () => {
  vi.spyOn(api, 'quiz').mockResolvedValue({ passed: false, score: 1, results: [{ correct: false, answer: 1, explanation: '' }, { correct: true, answer: 0, explanation: '' }] })
  const w = mount(LessonQuiz, { props: { lesson } })
  await w.findAll('input')[0]!.setValue()
  await w.findAll('input')[2]!.setValue()
  await w.find('form').trigger('submit')
  await flushPromises()
  expect(w.emitted('passed')).toBeUndefined()
  await w.findAll('button').find((b) => b.text() === 'Làm lại')!.trigger('click')
  expect(w.findAll('input').map((i) => (i.element as HTMLInputElement).checked)).toEqual([false, false, true, false])
})

it('ở mức Junior thì hỏi và chấm đúng bộ câu của mức đó', async () => {
  const quiz = vi.spyOn(api, 'quiz').mockResolvedValue({ passed: true, score: 1, results: [{ correct: true, answer: 1, explanation: '' }] })
  const deep = { ...lesson, levels: { junior: { quiz: [{ question: 'Sâu hơn?', options: ['m', 'n'] }] } } } as unknown as Lesson
  const w = mount(LessonQuiz, { props: { lesson: deep, level: 'junior' } })
  expect(w.text()).toContain('Sâu hơn?')
  expect(w.text()).not.toContain('A?')
  await w.findAll('input')[1]!.setValue()
  await w.find('form').trigger('submit')
  await flushPromises()
  expect(quiz).toHaveBeenCalledWith('kafka', [1], 'junior')
  expect(w.text()).toContain('xong mức Junior')
})
