import type { Demo, Frame, Tone } from './types'

const field = (start: string) => ({ name: 'nums', label: 'Mảng', kind: 'numbers' as const, start, max: 10 })

export const bubbleSort: Demo = {
  title: 'Nổi bọt, O(n²)',
  code: ['for (end = n - 1; end > 0; end--)', '  for (i = 0; i < end; i++)', '    if (nums[i] > nums[i + 1]) đổi chỗ'],
  fields: [field('5, 2, 8, 1, 6')],
  frames: ({ nums }: { nums: number[] }) => {
    const a = [...nums]
    const out: Frame[] = []
    let compared = 0
    const add = (say: string, line: number, end: number, i = -9, tone: Tone = 'look') =>
      out.push({ say, line, rows: [{ bars: true, cells: a.map((v, x) => ({ v, tone: x > end ? 'good' : x === i || x === i + 1 ? tone : undefined })) }], facts: [['Số lần so', compared]] })
    add('Mỗi lượt so từng cặp cạnh nhau, sai thứ tự thì đổi chỗ.', 1, a.length)
    for (let end = a.length - 1; end > 0; end--) {
      let swapped = false
      for (let i = 0; i < end; i++) {
        compared++
        const [x, y] = [a[i]!, a[i + 1]!]
        if (x > y) {
          a[i] = y
          a[i + 1] = x
          swapped = true
          add(`${x} lớn hơn ${y}, đổi chỗ.`, 3, end, i, 'mark')
        } else add(`${x} và ${y} đã đúng thứ tự.`, 3, end, i)
      }
      if (!swapped) {
        add('Cả lượt không đổi chỗ lần nào, vậy là đã xong, dừng sớm.', 1, -1)
        return out
      }
      add(`Hết một lượt: ${a[end]} là số lớn nhất còn lại, đã trôi về đúng chỗ.`, 1, end - 1)
    }
    add(`Xong sau ${compared} lần so. Mảng dài gấp đôi thì số lần so gấp khoảng bốn.`, 1, -1)
    return out
  },
}

export const mergeSort: Demo = {
  title: 'Mergesort, O(n log n)',
  code: ['chia đôi tới khi mỗi phần một số', 'trộn hai phần đã sắp:', '  so hai số đầu, lấy số nhỏ hơn', '  một bên hết thì nối phần còn lại'],
  fields: [field('6, 3, 9, 1, 7, 2')],
  frames: ({ nums }: { nums: number[] }) => {
    const out: Frame[] = []
    let taken = 0
    let parts = nums.map((n) => [n])
    const facts = (): [string, number][] => [['Số lần lấy', taken]]
    const show = (p: number[][], active: number[] = [], tone: Tone = 'look') => p.map((cells, i) => ({ label: `Phần ${i + 1}`, cells: cells.map((v) => ({ v, tone: active.includes(i) ? tone : undefined })) }))
    out.push({ say: 'Chia tới khi mỗi phần còn một số. Một số thì đương nhiên đã sắp.', line: 1, rows: show(parts), facts: facts() })
    while (parts.length > 1) {
      const next: number[][] = []
      for (let i = 0; i < parts.length; i += 2) {
        const [a, b] = [parts[i]!, parts[i + 1]]
        if (!b) {
          next.push(a)
          continue
        }
        const merged: number[] = []
        let [x, y] = [0, 0]
        const add = (say: string, line: number) =>
          out.push({ say, line, facts: facts(), rows: [
            { label: 'Trái', cells: a.map((v, k) => ({ v, tone: k < x ? 'off' : k === x ? 'look' : undefined })) },
            { label: 'Phải', cells: b.map((v, k) => ({ v, tone: k < y ? 'off' : k === y ? 'look' : undefined })) },
            { label: 'Kết quả', cells: merged.map((v) => ({ v, tone: 'good' })), empty: 'chưa có gì' },
          ] })
        add(`Trộn hai phần đã sắp: [${a.join(', ')}] và [${b.join(', ')}].`, 2)
        while (x < a.length && y < b.length) {
          const [p, q] = [a[x]!, b[y]!]
          if (p <= q) merged.push(a[x++]!)
          else merged.push(b[y++]!)
          taken++
          add(`So ${p} với ${q}, lấy ${Math.min(p, q)}. Số nhỏ nhất của mỗi bên luôn đứng đầu nên chỉ cần nhìn hai số.`, 3)
        }
        const rest = [...a.slice(x), ...b.slice(y)]
        merged.push(...rest)
        taken += rest.length
        x = a.length
        y = b.length
        add(`Một bên đã hết, nối nốt ${rest.join(', ')} vào.`, 4)
        next.push(merged)
      }
      parts = next
      out.push({ say: parts.length > 1 ? `Hết một tầng, còn ${parts.length} phần đã sắp. Trộn tiếp.` : `Xong. Mỗi tầng đi qua các số một lượt, và chỉ có khoảng log₂(${nums.length}) tầng.`, line: 2, rows: show(parts, parts.length > 1 ? [] : [0], 'good'), facts: facts() })
    }
    return out
  },
}

export const quickSort: Demo = {
  title: 'Quicksort',
  code: ['pivot = số cuối đoạn', 'for từng số trong đoạn', '  nhỏ hơn pivot thì dồn sang trái', 'đặt pivot vào giữa', 'làm tiếp với hai bên'],
  fields: [field('4, 9, 2, 7, 1, 5')],
  frames: ({ nums }: { nums: number[] }) => {
    const a = [...nums]
    const out: Frame[] = []
    const fixed = new Set<number>()
    let compared = 0
    const add = (say: string, line: number, lo: number, hi: number, tones: Record<number, Tone> = {}) =>
      out.push({ say, line, rows: [{ bars: true, cells: a.map((v, i) => ({ v, tone: fixed.has(i) ? 'good' : i < lo || i > hi ? 'off' : tones[i] })) }], facts: [['Số lần so', compared]] })
    const go = (lo: number, hi: number) => {
      if (lo > hi) return
      if (lo === hi) {
        fixed.add(lo)
        add(`Đoạn chỉ còn ${a[lo]}, đã đúng chỗ.`, 5, lo, hi)
        return
      }
      const pivot = a[hi]!
      add(`Lấy ${pivot} ở cuối đoạn làm mốc.`, 1, lo, hi, { [hi]: 'mark' })
      let store = lo
      for (let i = lo; i < hi; i++) {
        compared++
        const v = a[i]!
        const small = v < pivot
        if (small) {
          a[i] = a[store]!
          a[store] = v
          store++
        }
        add(small ? `${v} nhỏ hơn ${pivot}, dồn sang trái.` : `${v} không nhỏ hơn ${pivot}, để yên bên phải.`, 3, lo, hi, { [hi]: 'mark', [small ? store - 1 : i]: 'look' })
      }
      a[hi] = a[store]!
      a[store] = pivot
      fixed.add(store)
      add(`Đặt ${pivot} vào giữa: bên trái đều nhỏ hơn, bên phải thì không. ${pivot} đã ở đúng chỗ cuối cùng.`, 4, lo, hi)
      go(lo, store - 1)
      go(store + 1, hi)
    }
    go(0, a.length - 1)
    add('Mọi số đều đã đúng chỗ, và không cần mảng phụ.', 5, 0, a.length - 1)
    return out
  },
}
