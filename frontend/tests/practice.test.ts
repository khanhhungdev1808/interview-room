import { readdirSync, readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { workerSource, type TestResult } from '@/code/run'
import { drillDone, startDrill } from '@/git/drill'
import type { Lesson, Task } from '@/types'
import { RealGit, simState } from './helpers/realGit'

const lessons = readdirSync('../backend/resources/lessons').sort().flatMap((f) => (JSON.parse(readFileSync(`../backend/resources/lessons/${f}`, 'utf8')) as { lessons: Lesson[] }).lessons)

/** Chạy đúng đoạn mã mà worker chạy, chỉ thay self bằng một object giả. */
function judge(task: Task, code: string) {
  const messages: (TestResult & { i?: number; done?: boolean; missing?: boolean })[] = []
  const self = { postMessage: (m: never) => messages.push(m) }
  vm.runInNewContext(workerSource(task, code), { self }, { timeout: 4000 })
  return messages.filter((m) => m.done === undefined && (m.state as string) !== 'start')
}

describe.each(lessons.flatMap((l) => (l.tasks ?? []).map((t) => [`${l.slug}/${t.id}`, t] as const)))('bài viết code %s', (_, task) => {
  it('lời giải mẫu qua hết test, code khởi đầu thì không', () => {
    const results = judge(task, task.solution)
    expect(results.filter((r) => r.state !== 'pass')).toEqual([])
    expect(results).toHaveLength(task.tests.length)
    expect(judge(task, task.starter).some((r) => r.state === 'fail')).toBe(true)
  })
})

it('chấm: báo đúng dòng lỗi, báo thiếu hàm, không nhận bài sửa dữ liệu vào', () => {
  const task = lessons.flatMap((l) => l.tasks ?? []).find((t) => t.id === 'sort-products')!
  expect(judge(task, 'function sortProducts(p) {\n  return p.khongCo.length\n}')[0]!.error).toMatch(/TypeError/)
  expect(judge(task, 'const x = 1')).toEqual([{ missing: true }])
  const cheating = judge(task, 'function sortProducts(p) { return p.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)).map((x) => x.name) }')
  expect(cheating[0]!.error).toContain('đã bị sửa')
})

const drills = lessons.flatMap((l) => (l.drills ?? []).map((d) => [`${l.slug}/${d.id}`, d] as const))
describe.each(drills)('bài gõ lệnh Git %s', (_, drill) => {
  it('chưa làm thì chưa đạt, làm theo lời giải thì đạt, và Git thật cho ra kết quả y hệt', () => {
    expect(drillDone(drill, startDrill(drill))).toBe(false)
    for (const solution of [drill.solution, ...(drill.also ?? [])]) {
      const sim = startDrill(drill)
      const real = new RealGit()
      try {
        drill.setup.forEach((line) => real.run(line))
        for (const line of solution) expect([line, sim.run(line).ok]).toEqual([line, real.run(line).ok])
        expect(simState(sim)).toEqual(real.state())
      } finally {
        real.close()
      }
      expect(drillDone(drill, sim)).toBe(true)
    }
  })
})

it('các lệnh hoàn tác, stash, cherry-pick và conflict khi rebase chạy giống Git thật', () => {
  const script = [
    'echo 1 > a', 'git add .', 'git commit -m "một"', 'git switch -c x', 'echo 2 >> a', 'git commit -am "hai"', 'echo 3 > b', 'git add b', 'git commit -m "ba"',
    'git switch main', 'echo 9 >> a', 'git commit -am "chín"', 'git cherry-pick x', 'git switch x', 'git rebase main', 'echo 5 > a', 'git add a', 'git rebase --continue',
    'git switch main', 'git merge x', 'git revert --no-edit HEAD~1', 'echo dở >> a', 'git switch x', 'git stash', 'git switch x', 'git stash pop', 'git restore a',
    'git reset --soft HEAD~1', 'git commit -m "gọn"', 'git reset --hard HEAD~1', 'git reset --hard HEAD@{1}', 'git push', 'git push -u origin x', 'git commit --amend -m "sửa"', 'git push', 'git push --force-with-lease', 'git branch -d main',
  ]
  const sim = startDrill({ setup: [] } as never)
  const real = new RealGit()
  try {
    script.forEach((line, i) => {
      expect([line, sim.run(line).ok]).toEqual([line, real.run(line).ok])
      if (i > 2) expect([line, simState(sim)]).toEqual([line, real.state()])
    })
  } finally {
    real.close()
  }
})

it('sân tập Git không lỗi ngầm khi gõ tên trùng với thuộc tính có sẵn của JavaScript', () => {
  for (const line of ['git merge toString', 'git cherry-pick constructor', 'git switch __proto__', 'git show toString', 'git switch origin/constructor', 'cat valueOf']) {
    const sim = startDrill({ setup: ['echo 1 > a', 'git add .', 'git commit -m "một"'] } as never)
    const result = sim.run(line)
    expect([line, result.ok]).toEqual([line, false])
    expect(result.out).not.toBe('')
  }
})
