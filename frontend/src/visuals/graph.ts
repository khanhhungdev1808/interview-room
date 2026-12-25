import type { Demo, Frame, Net, Tone } from './types'

const places: Record<string, [number, number]> = { A: [38, 120], B: [128, 45], C: [128, 195], D: [232, 45], E: [232, 195], F: [322, 120], G: [404, 120] }
const near: Record<string, string[]> = { A: ['B', 'C'], B: ['A', 'D', 'E'], C: ['A', 'E'], D: ['B', 'F'], E: ['B', 'C', 'F'], F: ['D', 'E', 'G'], G: ['F'] }
const names = Object.keys(places)
const edges = names.flatMap((a) => near[a]!.filter((b) => a < b).map((b) => [a, b] as const))

function draw(tone: (n: string) => Tone | undefined, note: (n: string) => string | undefined, used: Set<string>): Net {
  return {
    width: 442, height: 245,
    nodes: names.map((id) => ({ id, label: id, x: places[id]![0], y: places[id]![1], tone: tone(id), note: note(id) })),
    links: edges.map(([from, to]) => ({ from, to, tone: used.has(from + to) || used.has(to + from) ? 'good' : undefined })),
  }
}
const field = { name: 's', label: 'Bắt đầu từ', kind: 'choice' as const, start: 'A', options: names }

export const bfs: Demo = {
  title: 'BFS lan từng lớp',
  code: ['queue = [start], đánh dấu start', 'while (queue còn)', '  lấy đỉnh ở đầu queue', '  hàng xóm chưa thăm: đánh dấu, thêm vào cuối'],
  fields: [field],
  frames: ({ s }: { s: string }) => {
    const out: Frame[] = []
    const distance: Record<string, number> = { [s]: 0 }
    const q = [s]
    const done = new Set<string>()
    const used = new Set<string>()
    const add = (say: string, line: number, now?: string, fresh: string[] = []) =>
      out.push({ say, line, net: draw((n) => (n === now ? 'look' : fresh.includes(n) ? 'mark' : done.has(n) ? 'good' : undefined), (n) => (distance[n] === undefined ? undefined : `${distance[n]} bước`), new Set(used)), rows: [{ label: 'Queue, đầu hàng ở bên trái', cells: q.map((v) => ({ v, tone: fresh.includes(v) ? 'mark' : undefined })), empty: 'rỗng' }] })
    add(`Cho ${s} vào queue và đánh dấu đã thăm.`, 1, undefined, [s])
    while (q.length) {
      const now = q.shift()!
      const fresh = near[now]!.filter((n) => distance[n] === undefined)
      for (const n of fresh) {
        distance[n] = distance[now]! + 1
        q.push(n)
        used.add(now + n)
      }
      add(fresh.length ? `Lấy ${now} ra. Hàng xóm mới: ${fresh.join(', ')}, cách ${s} ${distance[now]! + 1} bước. Cho vào cuối queue.` : `Lấy ${now} ra. Hàng xóm đều đã thăm.`, fresh.length ? 4 : 3, now, fresh)
      done.add(now)
    }
    add('Queue rỗng là xong. Số ghi cạnh mỗi đỉnh chính là đường ngắn nhất, vì BFS đi hết lớp gần rồi mới tới lớp xa.', 2)
    return out
  },
}

export const dfs: Demo = {
  title: 'DFS đi sâu rồi lùi',
  code: ['go(đỉnh): đánh dấu đã thăm', '  for từng hàng xóm', '    chưa thăm thì go(hàng xóm)', '  hết đường thì lùi lại'],
  fields: [field],
  frames: ({ s }: { s: string }) => {
    const out: Frame[] = []
    const order: string[] = []
    const path: string[] = []
    const used = new Set<string>()
    const add = (say: string, line: number, now?: string) =>
      out.push({ say, line, net: draw((n) => (n === now ? 'look' : path.includes(n) ? 'mark' : order.includes(n) ? 'good' : undefined), (n) => (order.includes(n) ? `thứ ${order.indexOf(n) + 1}` : undefined), new Set(used)), rows: [{ label: 'Đường đang đi', cells: path.map((v) => ({ v, tone: v === now ? 'look' : 'mark' })), empty: 'đã về hết' }] })
    const go = (n: string) => {
      order.push(n)
      path.push(n)
      add(order.length === 1 ? `Bắt đầu ở ${n}, đánh dấu đã thăm.` : `Đi tiếp vào ${n}, chưa quan tâm các ngả khác.`, order.length === 1 ? 1 : 3, n)
      for (const next of near[n]!) {
        if (order.includes(next)) continue
        used.add(n + next)
        go(next)
      }
      path.pop()
      if (path.length) add(`${n} không còn hàng xóm nào chưa thăm, lùi về ${path.at(-1)}.`, 4, path.at(-1))
    }
    go(s)
    add(`Đi hết: ${order.join(', ')}. Mỗi đỉnh thăm đúng một lần, nhưng thứ tự này không cho biết đường ngắn nhất.`, 4)
    return out
  },
}
