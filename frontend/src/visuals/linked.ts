import type { Demo, Frame, Net, Tone } from './types'

export const reverseList: Demo = {
  title: 'Đảo danh sách liên kết',
  code: ['prev = null, current = head', 'while (current)', '  next = current.next', '  current.next = prev', '  prev = current', '  current = next', 'return prev'],
  fields: [{ name: 'nums', label: 'Các nút', kind: 'numbers', start: '1, 2, 3, 4', max: 6 }],
  frames: ({ nums }: { nums: number[] }) => {
    const out: Frame[] = []
    const n = nums.length
    // to[i] là nút mà mũi tên của nút i đang chỉ tới, n nghĩa là null ở cuối, -1 là null ở đầu.
    const to = nums.map((_, i) => i + 1)
    const add = (say: string, line: number, who: { prev: number; current: number; next?: number }) => {
      const x = (i: number) => 36 + (i + 1) * 80
      const names: Record<number, string[]> = {}
      for (const [name, at] of Object.entries(who)) if (at !== undefined) (names[at] ??= []).push(name)
      const nullAt = [...new Set([...to.filter((t) => t === n || t === -1), ...Object.values(who).filter((v) => v === n || v === -1)])]
      const net: Net = {
        width: 72 + (n + 1) * 80, height: 150,
        nodes: [
          ...nums.map((v, i) => ({ id: i, x: x(i), y: 62, label: v, note: names[i]?.join(', '), tone: (i === who.current ? 'look' : i === who.prev ? 'good' : i === who.next ? 'mark' : undefined) as Tone | undefined })),
          ...nullAt.map((i) => ({ id: i, x: x(i), y: 62, label: 'null', tone: 'off' as Tone, note: names[i]?.join(', ') })),
        ],
        links: to.map((t, i) => ({ from: i, to: t, arrow: true, tone: t < i ? 'good' : undefined })),
      }
      out.push({ say, line, net })
    }
    let [prev, current] = [-1, 0]
    add('prev đứng trước danh sách nên là null. current là nút đầu.', 1, { prev, current })
    while (current < n) {
      const next = to[current]!
      const v = nums[current]
      add(`Nhớ nút sau ${v} vào next. Bỏ bước này là mất đường tới phần còn lại.`, 3, { prev, current, next })
      to[current] = prev
      add(`Quay mũi tên của ${v} về ${prev < 0 ? 'null' : nums[prev]}.`, 4, { prev, current, next })
      prev = current
      current = next
      add('Dời prev và current lên một bước.', 6, { prev, current })
    }
    add(`current đã là null. prev đang ở ${nums[prev]}, đó là đầu mới của danh sách.`, 7, { prev, current })
    return out
  },
}

export const brackets: Demo = {
  title: 'Kiểm tra ngoặc bằng stack',
  code: ['for từng ký tự c', '  ngoặc mở: push(c)', '  ngoặc đóng: pop() rồi so', 'cuối cùng stack phải rỗng'],
  fields: [{ name: 's', label: 'Chuỗi ngoặc', kind: 'text', start: '{[()()]}', max: 14, check: ({ s }: { s: string }) => (/^[()[\]{}]+$/.test(s) ? undefined : 'Chỉ nhập các ký tự ( ) [ ] { }') }],
  frames: ({ s }: { s: string }) => {
    const out: Frame[] = []
    const open: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
    const stack: string[] = []
    const add = (say: string, line: number, i: number, tone: Tone = 'look', top?: Tone) =>
      out.push({ say, line, rows: [{ label: 'Chuỗi', cells: [...s].map((v, x) => ({ v, tone: x === i ? tone : x < i ? 'off' : undefined })) }, { label: 'Stack, đỉnh ở bên phải', cells: stack.map((v, x) => ({ v, tone: x === stack.length - 1 ? top : undefined })), empty: 'rỗng' }] })
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!
      if (!(c in open)) {
        stack.push(c)
        add(`${c} là ngoặc mở, cất lên đỉnh stack để chờ cặp của nó.`, 2, i, 'look', 'look')
        continue
      }
      const top = stack.at(-1)
      if (top !== open[c]) {
        add(top ? `${c} là ngoặc đóng, nhưng đỉnh stack là ${top}, không phải ${open[c]}. Chuỗi không hợp lệ.` : `${c} là ngoặc đóng mà stack đang rỗng, không có gì để ghép. Chuỗi không hợp lệ.`, 3, i, 'mark', 'mark')
        return out
      }
      stack.pop()
      add(`${c} khớp với ${top} ở đỉnh stack. Lấy ${top} ra.`, 3, i, 'good')
    }
    add(stack.length ? `Hết chuỗi mà stack còn ${stack.join(' ')} chưa đóng. Không hợp lệ.` : 'Hết chuỗi và stack rỗng. Hợp lệ.', 4, s.length, 'look', 'mark')
    return out
  },
}
export const queue: Demo = {
  title: 'Queue giới hạn lượt gọi',
  code: ['request mới tới lúc now', 'bỏ ở đầu những cái cũ hơn now - 3000', 'thêm now vào cuối', 'số lượt = độ dài queue'],
  fields: [{ name: 'nums', label: 'Thời điểm các request (ms)', kind: 'numbers', start: '100, 900, 2500, 3200, 4100, 6900', max: 9, sort: true }],
  frames: ({ nums }: { nums: number[] }) => {
    const out: Frame[] = []
    const q: number[] = []
    for (const now of nums) {
      const old = q.filter((t) => t < now - 3000)
      if (old.length) out.push({ say: `Request lúc ${now}. ${old.join(', ')} đã quá 3.000 ms nên ra khỏi hàng, vào trước thì ra trước.`, line: 2, rows: [{ label: 'Queue, đầu hàng ở bên trái', cells: q.map((v) => ({ v, tone: old.includes(v) ? 'off' : undefined })) }] })
      q.splice(0, old.length)
      q.push(now)
      out.push({ say: `Cho ${now} vào cuối hàng. Trong 3.000 ms gần nhất có ${q.length} request.`, line: 3, rows: [{ label: 'Queue, đầu hàng ở bên trái', cells: q.map((v, i) => ({ v, tone: i === q.length - 1 ? 'look' : undefined })) }], facts: [['Số lượt', q.length]] })
    }
    return out
  },
}
