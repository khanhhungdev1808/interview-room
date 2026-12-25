import type { Commit, GitSim } from './sim'

export interface Spot { commit: Commit; x: number; y: number; lost: boolean; labels: { text: string; kind: 'head' | 'branch' | 'remote' }[] }

/** Xếp commit từ trái sang phải theo thứ tự ra đời, main nằm hàng đầu, mỗi nhánh một hàng, commit mồ côi xuống dưới cùng. */
export function layout(sim: GitSim): { spots: Spot[]; width: number; height: number } {
  const row = new Map<string, number>()
  const chain = (start: string | null | undefined, lane: number) => {
    let used = false
    for (let id = start ?? undefined; id && !row.has(id); id = sim.commits.get(id)!.parents[0]) {
      row.set(id, lane)
      used = true
    }
    return used
  }
  let lane = 0
  const names = Object.keys(sim.branches).sort((a, b) => Number(b === 'main') - Number(a === 'main'))
  for (const start of [...names.map((b) => sim.branches[b]), sim.detached, ...Object.values(sim.tracking)]) if (chain(start, lane)) lane++
  const alive = new Set(row.keys())
  // Cha thứ hai của merge commit, khi nhánh kia đã bị xoá nhãn.
  for (const id of [...alive]) for (const c of sim.reach(id)) if (!alive.has(c) && chain(c, lane)) lane++
  const living = new Set(row.keys())
  for (const { id } of sim.reflog) if (chain(id, lane)) lane++

  const shown = [...row.keys()].map((id) => sim.commits.get(id)!).sort((a, b) => a.n - b.n)
  const labels = (id: string) => sim.labels(id).map((text) => ({ text: text.replace('HEAD -> ', ''), kind: text.startsWith('HEAD') ? ('head' as const) : text.startsWith('origin/') ? ('remote' as const) : ('branch' as const) }))
  // Nhiều nhãn chồng lên nhau thì hàng phải cao hơn.
  const tags = Math.max(1, ...shown.map((c) => labels(c.id).length)) * 26
  const gap = 84 + tags
  const spots = shown.map((commit, i) => ({
    commit,
    x: 70 + i * 118,
    y: 30 + tags + row.get(commit.id)! * gap,
    lost: !living.has(commit.id),
    labels: labels(commit.id),
  }))
  return { spots, width: Math.max(320, 140 + (shown.length - 1) * 118), height: 92 + tags + Math.max(0, lane - 1) * gap }
}
