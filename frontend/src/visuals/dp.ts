import type { Demo, Frame, Tone } from './types'

export const coins: Demo = {
  title: 'Đổi tiền',
  code: ['dp[0] = 0, còn lại là ∞', 'for (i = 1; i <= amount; i++)', '  for từng đồng coin <= i', '    dp[i] = min(dp[i], dp[i - coin] + 1)', 'return dp[amount]'],
  fields: [
    { name: 'nums', label: 'Các đồng xu', kind: 'numbers', start: '1, 3, 4', max: 4, check: ({ nums }: { nums: number[] }) => (nums.some((n) => n < 1) ? 'Đồng xu phải từ 1 trở lên.' : undefined) },
    { name: 'n', label: 'Số tiền', kind: 'number', start: '6', check: ({ n }: { n: number }) => (n < 1 || n > 14 ? 'Chọn số tiền từ 1 tới 14 cho dễ nhìn.' : undefined) },
  ],
  frames: ({ nums, n }: { nums: number[]; n: number }) => {
    const out: Frame[] = []
    const kinds = [...new Set(nums)].sort((a, b) => a - b)
    const dp = Array<number>(n + 1).fill(Infinity)
    const last = Array<number>(n + 1).fill(0)
    dp[0] = 0
    const show = (x: number) => (x === Infinity ? '∞' : x)
    const add = (say: string, line: number, tones: Record<number, Tone> = {}) => out.push({ say, line, rows: [{ label: 'dp: số đồng ít nhất để đủ từng số tiền', cells: dp.map((v, i) => ({ v: show(v), sub: `${i} đ`, tone: tones[i] })) }] })
    add('Đủ 0 đồng thì cần 0 đồng xu. Các ô khác chưa biết.', 1, { 0: 'good' })
    for (let i = 1; i <= n; i++) {
      const usable = kinds.filter((c) => c <= i)
      const tries = usable.map((c) => `${c} (rồi thêm dp[${i - c}] = ${show(dp[i - c]!)})`)
      for (const c of usable) {
        if (dp[i - c]! + 1 < dp[i]!) {
          dp[i] = dp[i - c]! + 1
          last[i] = c
        }
      }
      add(
        !usable.length ? `Số tiền ${i} nhỏ hơn mọi đồng xu, không đổi được.`
        : dp[i] === Infinity ? `Số tiền ${i}: đồng cuối có thể là ${tries.join(' hoặc ')}, nhưng đều không ghép được.`
        : `Số tiền ${i}: đồng cuối có thể là ${tries.join(' hoặc ')}. Cách ít nhất dùng ${dp[i]} đồng.`,
        4,
        { ...Object.fromEntries(usable.map((c) => [i - c, 'mark' as Tone])), [i]: 'look' },
      )
    }
    if (dp[n] === Infinity) {
      add(`dp[${n}] vẫn là ∞, tức là không đổi được.`, 5, { [n]: 'mark' })
      return out
    }
    const used: number[] = []
    for (let i = n; i > 0; i -= last[i]!) used.push(last[i]!)
    const greedy: number[] = []
    let left = n
    for (const c of [...kinds].reverse()) while (left >= c) (greedy.push(c), (left -= c))
    const wrong = left > 0 ? ' Lấy đồng lớn nhất trước thì còn không đổi nổi.' : greedy.length > used.length ? ` Lấy đồng lớn nhất trước sẽ ra ${greedy.join(' + ')}, tốn tới ${greedy.length} đồng.` : ''
    add(`Đáp án: ${used.join(' + ')} = ${n}, dùng ${used.length} đồng.${wrong}`, 5, { [n]: 'good' })
    return out
  },
}

export const fibonacci: Demo = {
  title: 'Vì sao phải nhớ kết quả',
  code: ['fib(n):', '  if (n <= 2) return 1', '  if (đã nhớ n) return nhớ[n]', '  return nhớ[n] = fib(n - 1) + fib(n - 2)'],
  fields: [{ name: 'n', label: 'n', kind: 'number', start: '6', check: ({ n }: { n: number }) => (n < 3 || n > 12 ? 'Chọn n từ 3 tới 12.' : undefined) }],
  frames: ({ n }: { n: number }) => {
    const out: Frame[] = []
    const memo: Record<number, number> = {}
    let calls = 0
    const naive = (k: number): number => (k <= 2 ? 1 : 1 + naive(k - 1) + naive(k - 2))
    const add = (say: string, line: number, at: number, tone: Tone) =>
      out.push({ say, line, rows: [{ label: 'Kết quả đã nhớ', cells: Array.from({ length: n }, (_, i) => ({ v: memo[i + 1] ?? '?', sub: `fib(${i + 1})`, tone: i + 1 === at ? tone : memo[i + 1] ? undefined : 'off' })) }], facts: [['Lời gọi có nhớ', calls], ['Nếu không nhớ', naive(n)]] })
    const fib = (k: number): number => {
      calls++
      if (memo[k]) {
        add(`fib(${k}) đã tính rồi, lấy ${memo[k]} ra dùng, khỏi tính lại cả nhánh.`, 3, k, 'mark')
        return memo[k]
      }
      if (k <= 2) {
        memo[k] = 1
        add(`fib(${k}) bằng 1, biết ngay.`, 2, k, 'good')
        return 1
      }
      add(`fib(${k}) cần fib(${k - 1}) và fib(${k - 2}).`, 4, k, 'look')
      const value = fib(k - 1) + fib(k - 2)
      memo[k] = value
      add(`fib(${k}) = ${value}. Nhớ lại.`, 4, k, 'good')
      return value
    }
    const value = fib(n)
    add(`Kết quả ${value} sau ${calls} lời gọi. Không nhớ thì tốn ${naive(n)} lời gọi, và n = 50 thì tới hơn 25 tỉ.`, 4, n, 'good')
    return out
  },
}
