import { expect, it } from 'vitest'
import { levelAfter, levelOfInterview, lessonLink, toLevel } from '@/levels'

it('câu trả lời yếu dẫn về đúng mức của bài theo cấp phỏng vấn', () => {
  expect([1, 2, 3, 4, undefined].map(levelOfInterview)).toEqual(['basic', 'basic', 'junior', 'middle', 'basic'])
  expect(lessonLink('kafka', levelOfInterview(4))).toEqual({ path: '/hoc/kafka', query: { muc: 'middle' } })
  expect(lessonLink('kafka', levelOfInterview(2))).toEqual({ path: '/hoc/kafka', query: {} })
})

it('mức lạ trên địa chỉ thì coi là Cơ bản, và Middle là mức cuối', () => {
  expect(toLevel('senior')).toBe('basic')
  expect(levelAfter('basic')).toBe('junior')
  expect(levelAfter('middle')).toBeUndefined()
})
