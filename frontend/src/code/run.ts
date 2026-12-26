import type { Task } from '@/types'

export interface TestResult { state: 'pass' | 'fail' | 'slow' | 'skipped'; got?: string; error?: string; logs?: string }
export interface Outcome { results: TestResult[]; /** Lỗi khiến code không chạy được, ví dụ sai cú pháp. */ broken?: { message: string; line?: number } }
type Message = { i: number; state: 'start' } | ({ i: number } & TestResult) | { missing: true } | { done: true }

/** Phần chấm, chạy sau code của người học. Mọi thứ nằm trong một hàm nên không đụng tên biến của họ. */
function judge(fn: unknown, tests: { args: () => unknown[]; expected: () => unknown }[], task: Pick<Task, 'args' | 'returns' | 'unordered' | 'frozen'>, logs: string[], send: (m: Message) => void) {
  if (typeof fn !== 'function') return send({ missing: true })
  type Node = { value: unknown; next: Node | null }
  type Leaf = { value: unknown; left: Leaf | null; right: Leaf | null }
  const list = (xs: unknown[]) => xs.reduceRight<Node | null>((next, value) => ({ value, next }), null)
  const tree = (xs: unknown[]) => {
    const nodes = xs.map((value): Leaf | null => (value === null ? null : { value, left: null, right: null }))
    let child = 1
    for (const n of nodes) {
      if (!n) continue
      n.left = nodes[child++] ?? null
      n.right = nodes[child++] ?? null
    }
    return nodes[0] ?? null
  }
  const values = (head: unknown) => {
    if (head === null) return []
    const out: unknown[] = []
    const seen = new Set<unknown>()
    for (let n = head as Node | null; n; n = n.next) {
      if (typeof n !== 'object' || !('next' in n)) throw new Error('Kết quả phải là nút đầu danh sách hoặc null.')
      if (seen.has(n)) throw new Error('Danh sách trả về bị nối thành vòng, đi mãi không hết.')
      seen.add(n)
      out.push(n.value)
    }
    return out
  }
  const text = (x: unknown): string => {
    const raw = JSON.stringify(x, (_, v: unknown) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v === undefined ? 'undefined' : v)) ?? String(x)
    return raw.length > 160 ? `${raw.slice(0, 160)}…` : raw === '"undefined"' ? 'undefined' : raw
  }
  const sorted = (x: unknown) => (Array.isArray(x) ? x.map((g: unknown) => JSON.stringify(Array.isArray(g) ? [...(g as unknown[])].sort() : g)).sort() : x)
  const same = (a: unknown, b: unknown): boolean => {
    if (Object.is(a, b) || (a === 0 && b === 0)) return true
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]))
    return typeof a === 'object' && typeof b === 'object' && a !== null && b !== null && !Array.isArray(a) && !Array.isArray(b) && JSON.stringify(a) === JSON.stringify(b)
  }
  tests.forEach((test, i) => {
    logs.length = 0
    send({ i, state: 'start' })
    try {
      const raw = test.args()
      const before = task.frozen ? JSON.stringify(raw) : ''
      const given = raw.map((a, k) => (task.args?.[k] === 'list' ? list(a as unknown[]) : task.args?.[k] === 'tree' ? tree(a as unknown[]) : a))
      let got = (fn as (...a: unknown[]) => unknown)(...given)
      if (task.returns === 'list') got = values(got)
      const expected = test.expected()
      const right = task.unordered ? same(sorted(got), sorted(expected)) : same(got, expected)
      const changed = task.frozen && JSON.stringify(raw) !== before
      send({ i, state: right && !changed ? 'pass' : 'fail', got: text(got), error: right && changed ? 'Kết quả đúng nhưng dữ liệu vào đã bị sửa.' : undefined, logs: logs.slice(0, 20).join('\n') })
    } catch (e) {
      const line = /<anonymous>:(\d+)|blob:[^\s)]*?:(\d+):\d+/.exec((e as Error)?.stack ?? '')
      send({ i, state: 'fail', error: `${String(e)}${line ? ` (dòng ${line[1] ?? line[2]})` : ''}`, logs: logs.slice(0, 20).join('\n') })
    }
  })
  send({ done: true })
}

/** Code của người học đứng đầu tiên, cùng dòng với phần chuẩn bị, để số dòng trong thông báo lỗi đúng với ô soạn. */
export function workerSource(task: Task, code: string): string {
  const tests = task.tests.map((t) => `{args:()=>(${t.make ?? JSON.stringify(t.args)}),expected:()=>(${t.expect ?? JSON.stringify(t.expected)})}`).join(',')
  const { args, returns, unordered, frozen } = task
  const setup = 'const __logs=[];self.console={log:(...a)=>__logs.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)??String(x)).join(" "))};for(const k of["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB"])try{self[k]=undefined}catch{};'
  return `${setup}${code}\n;(${judge.toString()})(typeof ${task.fn}==='undefined'?undefined:${task.fn},[${tests}],${JSON.stringify({ args, returns, unordered, frozen })},__logs,(m)=>self.postMessage(m))`
}

const LIMIT = 3000
const BLOCKED = 'Trình duyệt này không chạy được code ngay trên trang.'

/** Chạy trong Web Worker: vòng lặp vô hạn không làm treo trang, quá giờ thì tắt hẳn worker. */
export function runTask(task: Task, code: string): Promise<Outcome> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([workerSource(task, code)], { type: 'text/javascript' }))
    let worker: Worker
    try {
      worker = new Worker(url)
    } catch {
      return resolve({ results: [], broken: { message: BLOCKED } })
    }
    const results: TestResult[] = task.tests.map(() => ({ state: 'skipped' }))
    let running = -1
    let timer = setTimeout(() => finish({ message: 'Code chạy quá 3 giây trước khi tới test đầu tiên. Có vòng lặp nào không dừng không?' }), LIMIT + 2000)
    const finish = (broken?: Outcome['broken']) => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(url)
      resolve({ results, broken })
    }
    worker.onmessage = ({ data }: MessageEvent<Message>) => {
      if ('missing' in data) return finish({ message: `Chưa thấy hàm ${task.fn}. Giữ nguyên tên hàm có sẵn nhé.` })
      if ('done' in data) return finish()
      if (data.state !== 'start') return void (results[data.i] = data)
      running = data.i
      clearTimeout(timer)
      timer = setTimeout(() => {
        results[running] = { state: 'slow' }
        finish()
      }, LIMIT)
    }
    worker.onerror = (e) => {
      e.preventDefault()
      const line = e.lineno && e.lineno <= code.split('\n').length ? e.lineno : undefined
      finish({ message: e.message ? e.message.replace(/^Uncaught /, '') : BLOCKED, line })
    }
  })
}
