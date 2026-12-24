import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { art, artOfTrack, logo, picture } from '@/art'

const folder = '../backend/resources/lessons/'
const groups = readdirSync(folder).map((f) => JSON.parse(readFileSync(folder + f, 'utf8')) as { key: string; lessons: { slug: string }[] })

it('bài học nào cũng có hình', () => {
  expect(groups.flatMap((g) => g.lessons).filter((l) => !art[l.slug]).map((l) => l.slug)).toEqual([])
})

it('không gọi tên hình nào mà thiếu file', () => {
  const things = Object.values(art).flatMap((a) => a.things)
  expect(things.filter((n) => !picture(n))).toEqual([])
  expect(Object.values(art).flatMap((a) => a.logos ?? []).filter((n) => !logo(n))).toEqual([])
})

it('mảng phỏng vấn nào cũng có hình', () => {
  const questions = JSON.parse(readFileSync('../backend/database/data/questions.json', 'utf8')) as { track: string }[]
  expect([...new Set(questions.map((q) => q.track))].filter((t) => !art[artOfTrack(t).slug])).toEqual([])
})
