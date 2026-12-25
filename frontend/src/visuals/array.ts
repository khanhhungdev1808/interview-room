import type { Cell, Demo, Frame, Tone } from './types'

const cells = (nums: (number | string)[], tone: (i: number) => Tone | undefined = () => undefined): Cell[] => nums.map((v, i) => ({ v, tone: tone(i) }))
const sortedNumbers = { name: 'nums', label: 'Mảng (tự sắp tăng dần)', kind: 'numbers' as const, max: 12, sort: true }

export const twoPointers: Demo = {
  title: 'Hai con trỏ',
  code: ['left = 0, right = cuối mảng', 'while (left < right)', '  sum = nums[left] + nums[right]', '  if (sum === target) return', '  if (sum < target) left++', '  else right--'],
  fields: [{ ...sortedNumbers, start: '1, 3, 4, 6, 9, 11' }, { name: 'target', label: 'Tổng cần tìm', kind: 'number', start: '13' }],
  frames: ({ nums, target }: { nums: number[]; target: number }) => {
    const out: Frame[] = []
    let left = 0
    let right = nums.length - 1
    const add = (say: string, line: number, done = false) =>
      out.push({ say, line, rows: [{ cells: cells(nums, (i) => (i < left || i > right ? 'off' : i === left || i === right ? (done ? 'good' : 'look') : undefined)), pointers: [{ at: left, name: 'left' }, { at: right, name: 'right' }] }], facts: left < right ? [['Tổng', nums[left]! + nums[right]!], ['Cần', target]] : [['Cần', target]] })
    add('Đặt left ở số nhỏ nhất, right ở số lớn nhất.', 1)
    while (left < right) {
      const sum = nums[left]! + nums[right]!
      const [a, b] = [nums[left], nums[right]]
      if (sum === target) {
        add(`${a} + ${b} = ${sum}, đúng tổng cần tìm. Xong sau ${out.length} bước, không phải thử mọi cặp.`, 4, true)
        return out
      }
      if (sum < target) {
        add(`${a} + ${b} = ${sum}, còn nhỏ hơn ${target}. Số bên phải đã lớn nhất rồi, nên ${a} không thể ghép với ai: bỏ nó, đẩy left sang phải.`, 5)
        left++
      } else {
        add(`${a} + ${b} = ${sum}, lớn hơn ${target}. Số bên trái đã nhỏ nhất rồi, nên bỏ ${b}, kéo right sang trái.`, 6)
        right--
      }
    }
    add('Hai con trỏ gặp nhau mà chưa thấy, tức là không có cặp nào.', 2)
    return out
  },
}

export const slidingWindow: Demo = {
  title: 'Cửa sổ trượt',
  code: ['sum = tổng k số đầu', 'best = sum', 'for (i = k; i < n; i++)', '  sum += nums[i] - nums[i - k]', '  best = max(best, sum)'],
  fields: [{ name: 'nums', label: 'Doanh thu từng ngày', kind: 'numbers', start: '2, 1, 5, 1, 3, 2, 7, 1', max: 12 }, { name: 'k', label: 'Số ngày liên tiếp', kind: 'number', start: '3', check: (v: { nums: number[]; k: number }) => (v.k < 1 || v.k > v.nums.length ? `Số ngày phải từ 1 tới ${v.nums.length}.` : undefined) }],
  frames: ({ nums, k }: { nums: number[]; k: number }) => {
    const out: Frame[] = []
    let sum = nums.slice(0, k).reduce((a, b) => a + b, 0)
    let best = sum
    let from = 0
    const add = (say: string, line: number, i: number, gone?: number) =>
      out.push({ say, line, rows: [{ cells: cells(nums, (x) => (x === gone ? 'off' : x === i && gone !== undefined ? 'mark' : x > i - k && x <= i ? 'look' : undefined)) }], facts: [['Tổng cửa sổ', sum], ['Tốt nhất', best]] })
    add(`Cộng ${k} số đầu tiên: ${sum}. Tạm coi đó là tốt nhất.`, 1, k - 1)
    for (let i = k; i < nums.length; i++) {
      sum += nums[i]! - nums[i - k]!
      const better = sum > best
      if (better) {
        best = sum
        from = i - k + 1
      }
      add(`Dịch sang phải: thêm ${nums[i]}, bỏ ${nums[i - k]}. Chỉ hai phép tính, không cộng lại cả đoạn. Tổng là ${sum}${better ? ', tốt hơn trước.' : '.'}`, better ? 5 : 4, i, i - k)
    }
    out.push({ say: `Hết mảng. ${k} ngày liên tiếp tốt nhất có tổng ${best}.`, line: 5, rows: [{ cells: cells(nums, (x) => (x >= from && x < from + k ? 'good' : undefined)) }], facts: [['Tốt nhất', best]] })
    return out
  },
}

export const twoSum: Demo = {
  title: 'Two Sum bằng hash map',
  code: ['seen = new Map()', 'for (i = 0; i < n; i++)', '  need = target - nums[i]', '  if (seen.has(need)) return', '  seen.set(nums[i], i)'],
  fields: [{ name: 'nums', label: 'Mảng', kind: 'numbers', start: '8, 3, 11, 5, 9, 2', max: 10 }, { name: 'target', label: 'Tổng cần tìm', kind: 'number', start: '14' }],
  frames: ({ nums, target }: { nums: number[]; target: number }) => {
    const out: Frame[] = []
    const seen = new Map<number, number>()
    const add = (say: string, line: number, i: number, hit?: number) =>
      out.push({
        say, line,
        rows: [
          { label: 'Mảng', cells: cells(nums, (x) => (hit !== undefined && (x === i || x === hit) ? 'good' : x === i ? 'look' : x < i ? 'off' : undefined)), pointers: i < nums.length ? [{ at: i, name: 'i' }] : [] },
          { label: 'Đã gặp', cells: [...seen].map(([v, at]) => ({ v, sub: `vị trí ${at}`, tone: at === hit ? 'good' : undefined })), empty: 'chưa có gì' },
        ],
        facts: i < nums.length ? [['Đang cầm', nums[i]!], ['Còn thiếu', target - nums[i]!]] : [],
      })
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i]!
      if (seen.has(need)) {
        add(`Cầm ${nums[i]}, cần thêm ${need}. Hỏi map: đã gặp ${need} ở vị trí ${seen.get(need)}. Xong.`, 4, i, seen.get(need))
        return out
      }
      add(`Cầm ${nums[i]}, cần thêm ${need}. Hỏi map: chưa gặp ${need}.`, 4, i)
      seen.set(nums[i]!, i)
      add(`Ghi ${nums[i]} vào map để những số sau hỏi tới.`, 5, i)
    }
    add('Đi hết mảng mà không có cặp nào.', 2, nums.length)
    return out
  },
}

export const buckets: Demo = {
  title: 'Bên trong bảng băm',
  code: ['ngăn = hàm băm(khoá) % 5', 'mở đúng ngăn đó', 'có khoá khác thì để chung ngăn'],
  fields: [{ name: 'nums', label: 'Các khoá', kind: 'numbers', start: '12, 7, 25, 32, 18, 5', max: 9 }],
  frames: ({ nums }: { nums: number[] }) => {
    const out: Frame[] = []
    const table: number[][] = [[], [], [], [], []]
    const draw = (at?: number, tone?: Tone) => table.map((b, i) => ({ label: `Ngăn ${i}`, cells: b.map((v, x) => ({ v, tone: i === at && x === b.length - 1 ? tone : undefined })), empty: 'trống' }))
    out.push({ say: 'Có 5 ngăn. Hàm băm ở đây đơn giản là lấy khoá chia cho 5 rồi lấy số dư.', line: 1, rows: draw() })
    for (const n of nums) {
      const at = ((n % 5) + 5) % 5
      const crowded = table[at]!.length > 0
      if (table[at]!.includes(n)) {
        out.push({ say: `${n} đã có trong ngăn ${at}. Mỗi khoá chỉ giữ một lần.`, line: 2, rows: draw(at) })
        continue
      }
      table[at]!.push(n)
      out.push({ say: crowded ? `${n} chia 5 dư ${at}. Ngăn ${at} đã có đồ, gọi là va chạm. Để chung ngăn, lúc tìm phải so thêm.` : `${n} chia 5 dư ${at}, vào ngăn ${at}.`, line: crowded ? 3 : 2, rows: draw(at, crowded ? 'mark' : 'look') })
    }
    const last = nums.at(-1)!
    const at = ((last % 5) + 5) % 5
    out.push({ say: `Tìm ${last}: tính ngay ra ngăn ${at} và chỉ xem ngăn đó, bốn ngăn kia không cần mở.`, line: 2, rows: table.map((b, i) => ({ label: `Ngăn ${i}`, cells: b.map((v) => ({ v, tone: i !== at ? 'off' : v === last ? 'good' : 'look' })), empty: 'trống' })) })
    return out
  },
}

export const binarySearch: Demo = {
  title: 'Tìm kiếm nhị phân',
  code: ['left = 0, right = cuối mảng', 'while (left <= right)', '  mid = giữa left và right', '  if (nums[mid] === target) return mid', '  if (nums[mid] < target) left = mid + 1', '  else right = mid - 1', 'return -1'],
  fields: [{ ...sortedNumbers, start: '2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 91' }, { name: 'target', label: 'Số cần tìm', kind: 'number', start: '45' }],
  frames: ({ nums, target }: { nums: number[]; target: number }) => {
    const out: Frame[] = []
    let left = 0
    let right = nums.length - 1
    const add = (say: string, line: number, mid?: number, tone: Tone = 'look') =>
      out.push({ say, line, rows: [{ cells: cells(nums, (i) => (i === mid ? tone : i < left || i > right ? 'off' : undefined)), pointers: [...(left <= right ? [{ at: left, name: 'left' }, { at: right, name: 'right' }] : []), ...(mid === undefined ? [] : [{ at: mid, name: 'mid' }])] }], facts: [['Còn lại', `${Math.max(0, right - left + 1)} số`], ['Cần tìm', target]] })
    add(`Cả ${nums.length} số đều có thể là đáp án.`, 1)
    while (left <= right) {
      const mid = Math.floor((left + right) / 2)
      const v = nums[mid]!
      if (v === target) {
        add(`Số ở giữa là ${v}, trúng rồi.`, 4, mid, 'good')
        return out
      }
      add(`Số ở giữa là ${v}, ${v < target ? `nhỏ hơn ${target}. Mảng đã sắp nên mọi số bên trái cũng nhỏ hơn: bỏ hết.` : `lớn hơn ${target}. Mọi số bên phải cũng lớn hơn: bỏ hết.`}`, v < target ? 5 : 6, mid)
      if (v < target) left = mid + 1
      else right = mid - 1
    }
    add(`Không còn số nào để xem, tức là ${target} không có trong mảng.`, 7)
    return out
  },
}
