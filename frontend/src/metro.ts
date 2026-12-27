import type { LessonGroup } from './types'

export type LessonSummary = LessonGroup['lessons'][number]
export interface Station { lesson: LessonSummary; line: Line; x: number; y: number; labelAbove: boolean }
export interface Line { key: string; name: string; color: string; path: string; stations: Station[]; done: number }

const COLUMN = 132
const ROW = 104
const LEFT = 74
const TOP = 74
export const MAP = { width: 1200, height: 868 }

/**
 * Ô [cột, hàng] của từng ga, theo đúng thứ tự bài trong nhóm. Không ô nào dùng hai lần,
 * nên nhãn không đè nhau. Các tuyến đổi hàng ở vài chỗ để ra dáng bản đồ metro.
 */
const layout: Record<string, { color: string; cells: [number, number][] }> = {
  nen: { color: 'light-dark(#0f7a5f, #4fc7a3)', cells: [[0, 2], [1, 2], [2, 2], [3, 2]] },
  algo: { color: 'light-dark(#8a4b1f, #e0a070)', cells: [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [8, 7], [7, 7]] },
  git: { color: 'light-dark(#c03a5b, #ff8fa8)', cells: [[0, 7], [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]] },
  ngon: { color: 'light-dark(#1c6bd8, #6ea8ff)', cells: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 0], [6, 0], [7, 0]] },
  fe: { color: 'light-dark(#c2337a, #f583b8)', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },
  be: { color: 'light-dark(#e5533d, #ff8f7c)', cells: [[5, 1], [6, 1], [7, 1], [8, 1], [8, 0]] },
  data: { color: 'light-dark(#b86e00, #f0b14a)', cells: [[4, 2], [5, 2], [6, 3], [7, 3], [8, 3], [8, 2]] },
  api: { color: 'light-dark(#7a45c9, #b794f6)', cells: [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 2], [7, 2]] },
  sys: { color: 'light-dark(#00889c, #4fd0e3)', cells: [[5, 5], [4, 5], [3, 5], [2, 4], [1, 4], [0, 4], [0, 3]] },
  ops: { color: 'light-dark(#5b6b66, #a9bcb5)', cells: [[0, 6], [0, 5], [1, 5], [2, 5], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4]] },
  ai: { color: 'light-dark(#6f7d00, #c9d84a)', cells: [[6, 5], [7, 5], [8, 5], [8, 4]] },
}

export const lineColor = (key: string) => layout[key]?.color ?? 'var(--mut)'

export function buildLines(groups: LessonGroup[]): Line[] {
  return groups.map((group) => {
    const cells = group.lessons.map((_, i) => cellOf(group.key, i))
    const line: Line = { key: group.key, name: group.label, color: lineColor(group.key), path: pathThrough(cells), stations: [], done: group.lessons.filter((l) => l.completed).length }
    line.stations = group.lessons.map((lesson, i) => {
      const [column, row] = cells[i]!
      return {
        lesson,
        line,
        x: x(column),
        y: y(row),
        // Nhãn nằm phía không có đường ray đi qua.
        labelAbove: (cells[i + 1]?.[1] ?? row) > row || (cells[i - 1]?.[1] ?? row) > row,
      }
    })
    return line
  })
}

const x = (column: number) => LEFT + column * COLUMN
const y = (row: number) => TOP + row * ROW

/** Thêm bài mà quên xếp chỗ thì đặt ở hàng cuối thay vì làm hỏng cả bản đồ. */
const cellOf = (key: string, i: number): [number, number] => layout[key]?.cells[i] ?? [i % 9, 7]

/** Đi ngang một đoạn, chéo 45 độ sang hàng khác, rồi lại đi ngang. */
function pathThrough(cells: [number, number][]) {
  return cells
    .map(([column, row], i) => {
      const previous = cells[i - 1]
      if (!previous) return `M${x(column)} ${y(row)}`
      if (previous[1] === row) return `H${x(column)}`
      if (previous[0] === column) return `V${y(row)}`
      const lead = (COLUMN - ROW) / 2
      return `H${x(previous[0]) + lead} L${x(column) - lead} ${y(row)} H${x(column)}`
    })
    .join(' ')
}

/** Ga nên tới tiếp: bài "học trước" xong rồi mới tới các mức sau. */
export function nextLesson(groups: LessonGroup[]) {
  const all = groups.flatMap((g) => g.lessons)
  return [1, 2, 3].flatMap((p) => all.filter((l) => l.priority === p)).find((l) => !l.completed)
}
