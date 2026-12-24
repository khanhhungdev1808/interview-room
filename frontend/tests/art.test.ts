import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { art, artOfTrack } from '@/art'
import { scenes } from '@/scenes'

const folder = '../backend/resources/lessons/'
const groups = readdirSync(folder).map((f) => JSON.parse(readFileSync(folder + f, 'utf8')) as { key: string; lessons: { slug: string }[] })

it('bài học nào cũng có hình, tuyến nào cũng có cảnh', () => {
  expect(groups.flatMap((g) => g.lessons).filter((l) => !art[l.slug]).map((l) => l.slug)).toEqual([])
  expect(groups.filter((g) => !scenes[g.key]).map((g) => g.key)).toEqual([])
})

it('mảng phỏng vấn nào cũng có hình', () => {
  const questions = JSON.parse(readFileSync('../backend/database/data/questions.json', 'utf8')) as { track: string }[]
  expect([...new Set(questions.map((q) => q.track))].filter((t) => !art[artOfTrack(t).slug])).toEqual([])
})
