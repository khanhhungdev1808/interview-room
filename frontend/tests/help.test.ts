import { expect, it } from 'vitest'
import { firstIdeas } from '@/help'

it('gợi ý câu hỏi theo thứ người học đang chỉ vào', () => {
  expect(firstIdeas({ passage: ' dependency tracking ' })[0]).toBe('“dependency tracking” là gì?')
  expect(firstIdeas({ passage: 'ref', kind: 'code' })[0]).toBe('“ref” là gì?')
  expect(firstIdeas({ passage: 'const price = ref(0)', kind: 'code' })[0]).toContain('từng dòng')
  expect(firstIdeas({ passage: 'Vue ghi nhớ chỗ nào đang dùng dữ liệu nào.' })[0]).toContain('đoạn này')
  expect(firstIdeas({ passage: 'ref', kind: 'mine' })[0]).toContain('sai ở đâu')
})
