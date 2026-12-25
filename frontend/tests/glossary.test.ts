import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { buildGlossary, guessLesson, split, type Entry } from '@/glossary'
import type { GlossaryData } from '@/types'

const read = (f: string) => JSON.parse(readFileSync(`../backend/resources/${f}`, 'utf8'))
const lessons = readdirSync('../backend/resources/lessons').flatMap((f) => read(`lessons/${f}`).lessons)
const glossary = buildGlossary({ ...read('glossary.json'), lessons } as GlossaryData)
const found = (text: string, lesson?: string) => split(glossary, text, lesson).filter((p) => p.entry).map((p) => p.text)

it('nhận ra thuật ngữ, không làm mất chữ nào', () => {
  const text = 'Request này cần CORS, còn DNS thì không.'
  // "Request" là từ phổ thông nên để yên, chỉ gạch chân từ chuyên ngành.
  expect(found(text)).toEqual(['CORS', 'DNS'])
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
  expect(split(glossary, 'DNS này gọi DNS kia', undefined, seen).filter((p) => p.entry)).toHaveLength(1)
  expect(split(glossary, 'DNS', undefined, seen).filter((p) => p.entry)).toHaveLength(0)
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
  const [key, thread] = split(glossary, 'foreign key và thread', 'nodejs').filter((p) => p.entry)
  expect(key?.entry).toMatchObject({ term: 'Khoá ngoại', en: 'foreign key' })
  expect(thread?.entry).toMatchObject({ term: 'luồng', en: 'thread' })
})

it('từ nhiều nghĩa được giải thích theo bài đang xem', () => {
  const meaning = (text: string, lesson?: string) => split(glossary, text, lesson).find((p) => p.entry)?.entry?.lesson?.slug
  expect(meaning('gặp lỗi thì rollback', 'spring-boot')).toBe('transaction')
  expect(meaning('gặp lỗi thì rollback', 'cicd')).toBe('cicd')
  expect(meaning('commit xong', 'spring-boot')).toBe('transaction')
  expect(meaning('commit xong', 'git')).toBe('git')
  expect(meaning('proxy bọc ngoài', 'spring-boot')).toBe('spring-boot')
})

it('câu trả lời về @Transactional bấm được vào mọi từ khoá, và từ nào cũng dẫn được về một bài', () => {
  const parts = split(glossary, '@Transactional tạo proxy bao quanh bean để commit transaction. Gặp exception thì rollback.', 'spring-boot').filter((p) => p.entry)
  expect(parts.map((p) => p.text)).toEqual(['@Transactional', 'proxy', 'bean', 'commit', 'transaction', 'exception', 'rollback'])
  expect(parts.every((p) => p.entry!.lesson ?? p.entry!.more)).toBe(true)
})

it('không nhận nhầm tên file, lệnh và từ trùng chữ nhưng khác nghĩa', () => {
  expect(found('Vào public/index.php rồi chạy vue-tsc', 'laravel')).toEqual([])
  expect(found('Docker đóng gói ứng dụng', 'docker')).toEqual([])
  expect(found('Kafka hợp với luồng sự kiện lớn', 'kafka')).toEqual([])
  expect(found('Chạy một luồng', 'nodejs')).toEqual(['luồng'])
})
