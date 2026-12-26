import { describe, expect, it } from 'vitest'
import { demos } from '@/visuals'
import type { Demo, Field, Frame } from '@/visuals/types'

const all = Object.entries(demos).flatMap(([lesson, list]) => list.map((d) => [`${lesson}: ${d.title}`, d] as const))

/** Số giả ngẫu nhiên có gốc cố định, để lần nào chạy cũng ra cùng dữ liệu. */
let seed = 1
const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
function guess(f: Field): unknown {
  if (f.kind === 'choice') return f.options![random(f.options!.length)]
  if (f.kind === 'text') {
    const letters = `${f.start}z`
    return Array.from({ length: random(Math.min(f.max ?? 8, 10)) + 1 }, () => letters[random(letters.length)]).join('')
  }
  if (f.kind === 'number') return random(30) - 5
  const list = Array.from({ length: random(f.max ?? 8) + 1 }, () => random(60) - 20)
  return f.sort ? list.sort((a, b) => a - b) : list
}
/** Hình nào cũng phải có lời, dòng code có thật, con trỏ và đường nối trỏ vào chỗ có thật. */
function problems(demo: Demo, frames: Frame[]) {
  const bad: string[] = []
  frames.forEach((f, i) => {
    if (!f.say || /undefined|NaN|\[object/.test(f.say)) bad.push(`bước ${i}: lời "${f.say}"`)
    if (f.line !== undefined && !demo.code[f.line - 1]) bad.push(`bước ${i}: dòng ${f.line}`)
    for (const [name, value] of f.facts ?? []) if (value === undefined || Number.isNaN(value)) bad.push(`bước ${i}: ${name} = ${value}`)
    for (const row of f.rows ?? []) if (row.cells.some((c) => c.v === undefined || Number.isNaN(c.v))) bad.push(`bước ${i}: ô trống`)
    const ids = new Set(f.net?.nodes.map((n) => n.id))
    for (const l of f.net?.links ?? []) if (!ids.has(l.from) || !ids.has(l.to)) bad.push(`bước ${i}: đường ${l.from}-${l.to}`)
    if (f.net?.nodes.some((n) => !Number.isFinite(n.x) || !Number.isFinite(n.y))) bad.push(`bước ${i}: toạ độ hỏng`)
  })
  return bad
}

describe.each(all)('%s', (_, demo) => {
  it('chạy được với mọi dữ liệu hợp lệ', () => {
    seed = 7
    let ran = 0
    for (let i = 0; i < 300; i++) {
      const values = Object.fromEntries(demo.fields.map((f) => [f.name, guess(f)])) as never
      if (demo.fields.some((f) => f.check?.(values))) continue
      ran++
      const frames = demo.frames(values)
      expect(frames.length).toBeGreaterThan(0)
      expect([values, problems(demo, frames)]).toEqual([values, []])
    }
    expect(ran).toBeGreaterThan(20)
  })
})
