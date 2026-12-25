import type { Drill } from '@/types'
import { GitSim, type Tree } from './sim'

const prepare = (setup: string[]) => {
  const sim = new GitSim()
  setup.forEach((line) => sim.run(line))
  return sim
}
export const startDrill = (drill: Drill) => prepare(drill.setup)

/**
 * Bài đạt khi lịch sử có cùng hình dạng với lời giải: cùng nhánh, cùng cha con, cùng file.
 * Không so lời commit. File người học tự tạo thì chỉ so tên, file có sẵn từ đầu thì so cả nội dung.
 */
export function drillDone(drill: Drill, sim: GitSim): boolean {
  if (sim.paused || Object.values(sim.changes()).some((list) => list.length)) return false
  const known = new Set<string>()
  const start = startDrill(drill)
  for (const tree of [start.work, ...[...start.commits.values()].map((c) => c.tree)]) Object.keys(tree).forEach((f) => known.add(f))
  const shape = (s: GitSim) => {
    const keys = new Map<string, string>()
    const files = (t: Tree) => Object.keys(t).sort().map((f) => (known.has(f) ? `${f}=${t[f]}` : f)).join('|')
    for (const c of [...s.commits.values()].sort((a, b) => a.n - b.n)) keys.set(c.id, `${files(c.tree)}<${c.parents.map((p) => keys.get(p)).join('&')}>`)
    return (id?: string | null) => (id ? keys.get(id) : undefined)
  }
  const mine = shape(sim)
  return [drill.solution, ...(drill.also ?? [])].some((solution) => {
    const goal = prepare([...drill.setup, ...solution])
    const wanted = shape(goal)
    if (sim.branch !== goal.branch || mine(sim.head) !== wanted(goal.head)) return false
    if (!Object.entries(goal.server).every(([b, id]) => mine(sim.server[b]) === wanted(id))) return false
    // Gộp xong rồi xoá nhánh thì vẫn tính là đúng.
    return Object.entries(goal.branches).every(([b, id]) => (sim.branches[b] ? mine(sim.branches[b]) === wanted(id) : goal.reach(goal.head).has(id)))
  })
}
