import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { backends, frontends, stageSlugs, stagesOf, toRoad } from '@/roads'
import type { LessonGroup } from '@/types'

const folder = '../backend/resources/lessons/'
const lessons = readdirSync(folder).flatMap((f) => (JSON.parse(readFileSync(folder + f, 'utf8')) as { lessons: { slug: string; before: string[] }[] }).lessons)
const before = new Map(lessons.map((l) => [l.slug, l.before]))
const every = (['backend', 'frontend', 'fullstack'] as const).flatMap((road) => Object.keys(backends).flatMap((back) => Object.keys(frontends).map((front) => ({ road, back, front }))))

it('lộ trình nào cũng chỉ gồm bài có thật, không lặp, bài cần biết trước đứng trước', () => {
  for (const choice of every) {
    const name = Object.values(choice).join('/')
    const slugs = stageSlugs(choice).flatMap((s) => s.slugs)
    expect(slugs.filter((s) => !before.has(s)), name).toEqual([])
    expect(new Set(slugs).size, name).toBe(slugs.length)
    const late = slugs.flatMap((s, i) => before.get(s)!.filter((b) => slugs.indexOf(b) > i).map((b) => `${b} phải đứng trước ${s}`))
    expect(late, name).toEqual([])
  }
})

it('không bắt học bài cần biết trước mà lại không có trong lộ trình', () => {
  const missing = every.flatMap((choice) => {
    const slugs = stageSlugs(choice).flatMap((s) => s.slugs)
    return slugs.flatMap((s) => before.get(s)!.filter((b) => !slugs.includes(b)).map((b) => `${choice.road}/${choice.back}/${choice.front}: ${s} cần ${b}`))
  })
  expect([...new Set(missing)]).toEqual([])
})

it('chỉ học một ngôn ngữ backend và một framework giao diện đã chọn', () => {
  const slugs = stageSlugs({ road: 'fullstack', back: 'laravel', front: 'vue' }).flatMap((s) => s.slugs)
  expect(slugs).toEqual(expect.arrayContaining(['php', 'laravel', 'vue']))
  for (const other of ['java', 'spring-boot', 'csharp', 'react', 'nextjs', 'angular']) expect(slugs).not.toContain(other)
})

it('lựa chọn lạ thì quay về mặc định, đi tự do thì không có chặng', () => {
  expect(toRoad('constructor')).toBe('all')
  expect(stageSlugs({ road: 'all', back: 'x', front: 'y' })).toEqual([])
  expect(stageSlugs({ road: 'backend', back: 'toString', front: '' })[0]!.slugs).toContain('php')
  const groups = [{ key: 'api', label: 'API', lessons: [{ slug: 'http' }] }] as unknown as LessonGroup[]
  expect(stagesOf(groups, { road: 'frontend', back: 'laravel', front: 'vue' }).map((s) => s.lessons.length)).toEqual([1])
})
