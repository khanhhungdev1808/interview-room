import { expect, it } from 'vitest'
import { annotate } from '@/annotate'
import { buildLines, nextLesson } from '@/metro'
import { matches } from '@/search'
import type { Annotation, LessonGroup } from '@/types'

const note = (quote: string): Annotation => ({ quote, kind: 'wrong', comment: '', fix: '' })

it('cắt câu trả lời quanh các đoạn có nhận xét, giữ dấu câu với đoạn trước', () => {
  const parts = annotate('Dùng ref, còn reactive nhận số. Hết.', [note('reactive nhận số'), note('Dùng ref')])
  expect(parts.map((p) => p.text)).toEqual(['Dùng ref,', 'reactive nhận số.', 'Hết.'])
  expect(parts.map((p) => Boolean(p.note))).toEqual([true, true, false])
  expect(parts[1]!.lead).toBe('còn')
})

it('bỏ nhận xét trích sai hoặc chồng lên nhau, không làm mất chữ nào', () => {
  const parts = annotate('abc def ghi', [note('abc def'), note('def ghi'), note('không có')])
  expect(parts.map((p) => p.text).join(' ')).toBe('abc def ghi')
  expect(annotate('nguyên văn').map((p) => p.text)).toEqual(['nguyên văn'])
})

it('bản đồ: không có hai ga trùng chỗ, và biết ga nào nên tới tiếp', () => {
  const sizes = { nen: 2, algo: 10, git: 7, ngon: 8, fe: 4, be: 5, data: 6, api: 6, sys: 5, ops: 7, ai: 4 }
  const groups = Object.entries(sizes).map(([key, n]) => ({
    key, label: key, lessons: Array.from({ length: n }, (_, i) => ({ slug: `${key}${i}`, priority: i === 0 ? 1 : 2, completed: key === 'nen' })),
  })) as unknown as LessonGroup[]
  const places = buildLines(groups).flatMap((l) => l.stations.map((s) => `${s.x},${s.y}`))
  expect(new Set(places).size).toBe(64)
  expect(nextLesson(groups)?.slug).toBe('algo0')
})

it('tìm không dấu, không cần đúng thứ tự', () => {
  expect(matches('tan phan', 'Kafka và hệ thống Phân Tán')).toBe(true)
  expect(matches('đơn', 'don')).toBe(true)
  expect(matches('xyz', 'Kafka')).toBe(false)
})
