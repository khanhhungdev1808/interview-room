import type { Demo, Frame, Net, Tone } from './types'

/** Cây nhị phân lưu trong mảng: con của i nằm ở 2i + 1 và 2i + 2. */
function treeNet(values: (number | undefined)[], tone: (i: number) => Tone | undefined = () => undefined): Net {
  const last = values.reduce<number>((m, v, i) => (v === undefined ? m : i), 0)
  const depth = Math.floor(Math.log2(last + 1))
  const width = Math.max(320, 2 ** depth * 74)
  const place = (i: number) => {
    const level = Math.floor(Math.log2(i + 1))
    return { x: (width / 2 ** level) * (i - 2 ** level + 1.5), y: 34 + level * 74 }
  }
  const live = values.map((v, i) => [v, i] as const).filter(([v]) => v !== undefined)
  return { width, height: 68 + depth * 74, nodes: live.map(([v, i]) => ({ id: i, label: v!, tone: tone(i), ...place(i) })), links: live.filter(([, i]) => i > 0).map(([, i]) => ({ from: (i - 1) >> 1, to: i })) }
}

export const heapDemo: Demo = {
  title: 'Min heap: thêm rồi lấy nhỏ nhất',
  code: ['thêm: đặt vào cuối mảng', '  nhỏ hơn cha thì đổi chỗ với cha', 'lấy nhỏ nhất: lấy gốc ra', '  đưa số cuối lên gốc', '  lớn hơn con thì đổi với con nhỏ hơn'],
  fields: [{ name: 'nums', label: 'Các số thêm vào', kind: 'numbers', start: '7, 4, 9, 2, 5, 1', max: 10 }],
  frames: ({ nums }: { nums: number[] }) => {
    const h: number[] = []
    const out: Frame[] = []
    const add = (say: string, line: number, tones: Record<number, Tone> = {}) => out.push({ say, line, net: h.length ? treeNet(h, (i) => tones[i]) : undefined, rows: [{ label: 'Cùng heap đó, lưu trong mảng', cells: h.map((v, i) => ({ v, tone: tones[i] })), empty: 'rỗng' }] })
    const swap = (a: number, b: number) => ([h[a], h[b]] = [h[b]!, h[a]!])
    for (const n of nums) {
      h.push(n)
      let i = h.length - 1
      add(`Thêm ${n} vào chỗ trống cuối cùng.`, 1, { [i]: 'look' })
      while (i > 0 && h[(i - 1) >> 1]! > h[i]!) {
        const p = (i - 1) >> 1
        swap(i, p)
        add(`${n} nhỏ hơn cha là ${h[i]}, đổi chỗ để đi lên.`, 2, { [p]: 'look', [i]: 'mark' })
        i = p
      }
    }
    add(`Số nhỏ nhất luôn nằm ở gốc: ${h[0]}. Các số còn lại chưa chắc đã theo thứ tự.`, 2, { 0: 'good' })
    if (h.length < 2) return out
    const min = h[0]!
    h[0] = h.pop()!
    add(`Lấy ${min} ra, đưa số cuối là ${h[0]} lên gốc.`, 4, { 0: 'mark' })
    for (let i = 0; ;) {
      const small = [2 * i + 1, 2 * i + 2].filter((c) => c < h.length).sort((a, b) => h[a]! - h[b]!)[0]
      if (small === undefined || h[small]! >= h[i]!) break
      swap(i, small)
      add(`${h[small]} lớn hơn con ${h[i]}, đổi chỗ để đi xuống.`, 5, { [small]: 'mark', [i]: 'look' })
      i = small
    }
    add(`Xong. Số nhỏ nhất tiếp theo là ${h[0]}. Mỗi lần chỉ đi dọc một nhánh nên tốn O(log n).`, 3, { 0: 'good' })
    return out
  },
}

export const searchTree: Demo = {
  title: 'Cây tìm kiếm nhị phân',
  code: ['bắt đầu ở gốc', 'nhỏ hơn thì sang trái', 'lớn hơn thì sang phải', 'gặp chỗ trống: đặt vào, hoặc không có'],
  fields: [
    { name: 'nums', label: 'Thêm lần lượt', kind: 'numbers', start: '8, 3, 10, 6, 14, 1', max: 9 },
    { name: 'target', label: 'Số cần tìm', kind: 'number', start: '6' },
  ],
  frames: ({ nums, target }: { nums: number[]; target: number }) => {
    const t: (number | undefined)[] = []
    const out: Frame[] = []
    const add = (say: string, line: number, tones: Record<number, Tone> = {}) => out.push({ say, line, net: treeNet(t, (i) => tones[i]) })
    for (const n of nums) {
      let i = 0
      const way: number[] = []
      while (t[i] !== undefined && t[i] !== n) {
        way.push(t[i]!)
        i = 2 * i + (n < t[i]! ? 1 : 2)
      }
      if (t[i] === n) continue
      // Cây quá lệch thì hình không vẽ vừa.
      if (i > 62) {
        add(`${n} phải nằm ở tầng thứ bảy, hình không vẽ nổi nữa. Đây chính là cây bị lệch: mỗi tầng chỉ có một nút, tìm kiếm thành O(n).`, 4)
        break
      }
      t[i] = n
      add(way.length ? `Thêm ${n}: ${way.map((w) => (n < w ? `nhỏ hơn ${w} thì sang trái` : `lớn hơn ${w} thì sang phải`)).join(', ')}, gặp chỗ trống thì đặt vào.` : `${n} là số đầu tiên nên làm gốc.`, way.length ? 4 : 1, { [i]: 'look' })
    }
    let i = 0
    const seen: Record<number, Tone> = {}
    while (t[i] !== undefined) {
      if (t[i] === target) {
        add(`Tìm ${target}: thấy rồi, chỉ xem ${Object.keys(seen).length + 1} nút trên ${t.filter((v) => v !== undefined).length}.`, 4, { ...seen, [i]: 'good' })
        return out
      }
      const left = target < t[i]!
      add(`Tìm ${target}: ${left ? 'nhỏ' : 'lớn'} hơn ${t[i]}, sang ${left ? 'trái' : 'phải'}. Cả nhánh bên kia khỏi xem.`, left ? 2 : 3, { ...seen, [i]: 'look' })
      seen[i] = 'off'
      i = 2 * i + (left ? 1 : 2)
    }
    add(`Gặp chỗ trống, vậy ${target} không có trong cây.`, 4, seen)
    return out
  },
}

export const factorial: Demo = {
  title: 'Đệ quy và call stack',
  code: ['function giaiThua(n)', '  if (n <= 1) return 1', '  return n * giaiThua(n - 1)'],
  fields: [{ name: 'n', label: 'n', kind: 'number', start: '4', check: ({ n }: { n: number }) => (n < 1 || n > 7 ? 'Chọn n từ 1 tới 7 cho dễ nhìn.' : undefined) }],
  frames: ({ n }: { n: number }) => {
    const out: Frame[] = []
    const stack: { v: string; sub?: string }[] = []
    const add = (say: string, line: number, tone: Tone) => out.push({ say, line, rows: [{ label: 'Call stack, lời gọi mới nhất ở bên phải', cells: stack.map((c, i) => ({ ...c, tone: i === stack.length - 1 ? tone : undefined })), empty: 'rỗng' }] })
    for (let i = n; i >= 1; i--) {
      stack.push({ v: `gt(${i})`, sub: i > 1 ? 'đang chờ' : undefined })
      add(i > 1 ? `giaiThua(${i}) cần giaiThua(${i - 1}) mới tính tiếp được, nên nằm chờ.` : 'n bằng 1: điều kiện dừng, trả lời ngay là 1.', i > 1 ? 3 : 2, i > 1 ? 'look' : 'good')
    }
    let result = 1
    for (let i = 2; i <= n; i++) {
      stack.pop()
      const before = result
      result *= i
      stack[stack.length - 1] = { v: `gt(${i})`, sub: `${i} × ${before}` }
      add(`giaiThua(${i - 1}) trả về ${before}. giaiThua(${i}) tính tiếp: ${i} × ${before} = ${result}.`, 3, 'good')
    }
    stack.pop()
    add(`Lời gọi cuối cùng cũng xong, call stack rỗng. Kết quả là ${result}.`, 3, 'good')
    return out
  },
}

export const subsetsDemo: Demo = {
  title: 'Quay lui: mọi tập con',
  code: ['go(i):', '  hết phần tử: ghi lại kết quả', '  chọn nums[i], go(i + 1)', '  bỏ nums[i] ra', '  không chọn, go(i + 1)'],
  fields: [{ name: 's', label: 'Phần tử (2 hoặc 3 chữ cái)', kind: 'text', start: 'ABC', max: 3, check: ({ s }: { s: string }) => (/^\p{L}{2,3}$/u.test(s) && new Set(s).size === s.length ? undefined : 'Nhập 2 hoặc 3 chữ cái khác nhau.') }],
  frames: ({ s }: { s: string }) => {
    const out: Frame[] = []
    const found: string[] = []
    const chosen: string[] = []
    const visited: Record<number, Tone> = {}
    const labels: (string | undefined)[] = ['∅']
    const add = (say: string, line: number, at: number) => {
      const net = treeNet(labels as never, (i) => (i === at ? (line === 2 ? 'good' : 'look') : visited[i]))
      out.push({ say, line, net, rows: [{ label: 'Tập con đã tìm được', cells: found.map((v) => ({ v })), empty: 'chưa có' }], facts: [['Đang chọn', chosen.join('') || '∅']] })
    }
    const go = (i: number, at: number) => {
      labels[at] = chosen.join('') || '∅'
      if (i === s.length) {
        found.push(chosen.join('') || '∅')
        visited[at] = 'good'
        add(`Đã quyết định xong cả ${s.length} phần tử. Ghi lại ${found.at(-1)}.`, 2, at)
        return
      }
      add(i === 0 ? 'Mỗi phần tử có hai khả năng: chọn (nhánh trái) hoặc không chọn (nhánh phải).' : `Xét tới ${s[i]}.`, 1, at)
      chosen.push(s[i]!)
      go(i + 1, 2 * at + 1)
      chosen.pop()
      add(`Quay lui: bỏ ${s[i]} ra, thử nhánh không chọn ${s[i]}.`, 4, at)
      go(i + 1, 2 * at + 2)
    }
    go(0, 0)
    out.push({ ...out.at(-1)!, say: `Đi hết cây: ${found.length} tập con, đúng bằng 2 mũ ${s.length}.`, line: 1 })
    return out
  },
}
