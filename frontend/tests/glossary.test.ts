import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { buildGlossary, guessLesson, split, type Entry } from '@/glossary'
import type { GlossaryData } from '@/types'

const read = (f: string) => JSON.parse(readFileSync(`../backend/resources/${f}`, 'utf8'))
const lessons = readdirSync('../backend/resources/lessons').flatMap((f) => read(`lessons/${f}`).lessons)
const glossary = buildGlossary({ ...read('glossary.json'), lessons } as GlossaryData)
const found = (text: string, lesson?: string) => split(glossary, text, lesson).filter((p) => p.entry).map((p) => p.text)

it('nhận ra thuật ngữ, không làm mất chữ nào', () => {
  const text = 'Backend nhận request rồi trả JSON.'
  expect(found(text)).toEqual(['Backend', 'request', 'JSON'])
  expect(split(glossary, text).map((p) => p.text).join('')).toBe(text)
})

it('không bắt nhầm từ nằm trong từ khác, và từ dài được ưu tiên', () => {
  expect(found('JavaScript khác Java')).toEqual(['JavaScript', 'Java'])
  expect(found('chạy bất đồng bộ')).toEqual(['bất đồng bộ'])
  expect(found('cổng thanh toán và phiên bản mới')).toEqual([])
  expect(found('Viết C#, chạy trên .NET.')).toEqual(['C#'])
})

it('nghĩa trong bài đang đọc được ưu tiên, từ chung chung thì không gạch chân ở bài khác', () => {
  const state = (lesson: string) => split(glossary, 'File state rất quan trọng', lesson).find((p) => p.entry)?.entry?.lesson?.slug
  expect(state('terraform')).toBe('terraform')
  expect(state('react')).toBe('react')
  expect(found('Plan của nhóm')).toEqual([])
  // Đang đọc bài Kafka thì chữ Kafka không dẫn về chính nó.
  expect(found('Kafka và Redis', 'kafka')).toEqual(['Redis'])
})

it('mỗi thuật ngữ chỉ gạch chân một lần khi dùng chung danh sách đã gặp', () => {
  const seen = new Set<Entry>()
  expect(split(glossary, 'API này gọi API kia', undefined, seen).filter((p) => p.entry)).toHaveLength(1)
  expect(split(glossary, 'API', undefined, seen).filter((p) => p.entry)).toHaveLength(0)
})

it('đoán được bài cho câu hỏi do AI soạn', () => {
  expect(guessLesson(glossary, 'Vì sao bạn chọn Redis làm cache?')).toBe('redis')
  expect(guessLesson(glossary, 'Hãy giới thiệu về bản thân')).toBeUndefined()
})

it('thuật ngữ riêng của bài có ví dụ cụ thể', () => {
  const offset = split(glossary, 'Lưu offset lại', 'kafka').find((p) => p.entry)?.entry
  expect(offset?.example).toContain('121')
})

it('thuật ngữ tiếng Việt nhận ra được cả bằng tên gốc tiếng Anh', () => {
  const [key, thread] = split(glossary, 'foreign key và thread').filter((p) => p.entry)
  expect(key?.entry).toMatchObject({ term: 'Khoá ngoại', en: 'foreign key' })
  expect(thread?.entry).toMatchObject({ term: 'luồng', en: 'thread' })
})
