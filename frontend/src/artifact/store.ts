import type { Answer, Explanation, Feedback, Language, Summary } from '@/types'
import { use, type Collection } from './claude'

/** Một câu trong bản lưu. Các khoá ngắn t, q, p, a có từ phiên bản đầu, giữ nguyên để đọc được lịch sử cũ. */
export interface StoredItem {
  t: string
  q: string
  p: string[]
  a: string
  score: number | null
  status?: Answer['status']
  code?: string
  sec?: number
  by?: string
  attempt?: number
  feedback?: Feedback | null
  follow?: Answer['follow_up']
  revisions?: { attempt: number; content: string; score: number }[]
  /* Chỉ có ở bản cũ. */
  verdict?: string
  missing?: string[]
  wrong?: string[]
  model?: string
}
export interface StoredSession {
  at: number
  name: string
  level: number
  score: number | null
  items: StoredItem[]
  status?: 'preparing' | 'in_progress' | 'completed' | 'failed'
  completedAt?: number
  count?: number
  language?: Language
  seconds?: number | null
  summary?: Summary | null
  summaryStatus?: 'pending' | 'done' | 'failed' | null
}

export interface Practice { code?: string; solved: boolean }

export const sessions = new Map<number, StoredSession>()
export const learned = new Set<string>()
/** Bài viết code và bài gõ lệnh Git, khoá là "bài học.mã bài". */
export const practiced = new Map<string, Practice>()
export const asks = new Map<number, Explanation>()
let sessionDocs: Collection<StoredSession> | null = null
let lessonDocs: Collection<{ at: number }> | null = null
let askDocs: Collection<Explanation> | null = null
let practiceDocs: Collection<Practice> | null = null

export const ready: Promise<void> = (async () => {
  const [db, user] = await Promise.all([use('db'), use('user')])
  const id = db && user ? await user.id() : null
  if (!db || !id) return
  sessionDocs = db.collection(`data/users/${id}`)
  lessonDocs = db.collection(`data/users/${id}/lists/learn`)
  askDocs = db.collection(`data/users/${id}/lists/asks`)
  practiceDocs = db.collection(`data/users/${id}/lists/practice`)
  const [old, done, asked, work] = await Promise.all([sessionDocs.get(), lessonDocs.get(), askDocs.get().catch(() => ({ docs: [] })), practiceDocs.get().catch(() => ({ docs: [] }))])
  for (const doc of old.docs) {
    const s = doc.data()
    // Bản đọc ra bị đóng băng, phải chép lại mới sửa được.
    if (s && Array.isArray(s.items)) sessions.set(Number(doc.id), upgrade(structuredClone(s)))
  }
  done.docs.forEach((doc) => learned.add(doc.id))
  for (const doc of work.docs) {
    const p = doc.data()
    if (p) practiced.set(doc.id, structuredClone(p))
  }
  for (const doc of [...asked.docs].sort((a, b) => Number(a.id) - Number(b.id))) {
    const a = doc.data()
    if (a?.question) asks.set(Number(doc.id), structuredClone(a))
  }
})().catch(() => {})

/** Chờ dữ liệu cũ tối đa 10 giây rồi vẫn cho dùng. */
export const loaded = () => Promise.race([ready, new Promise<void>((r) => setTimeout(r, 10_000))])

function upgrade(s: StoredSession): StoredSession {
  if (s.status) {
    // Đang chấm dở mà đóng trang thì lần sau cho nộp lại, không để chờ mãi.
    if (s.status === 'preparing') s.status = 'failed'
    if (s.summaryStatus === 'pending') s.summaryStatus = 'failed'
    for (const i of s.items) {
      if (i.status === 'grading') i.status = 'failed'
      if (i.follow?.status === 'grading') i.follow.status = 'failed'
    }
    return s
  }
  return {
    ...s,
    status: 'completed',
    completedAt: s.at,
    items: s.items.map((i) => ({
      ...i,
      status: i.a ? 'graded' : 'skipped',
      feedback: i.a ? { verdict: i.verdict ?? '', good: [], missing: i.missing ?? [], wrong: i.wrong ?? [], model_answer: i.model ?? '' } : null,
    })),
  }
}

/** Mỗi buổi chỉ có một lần ghi chạy tại một thời điểm, lần sau chờ lần trước xong. */
const writing = new Map<number, Promise<unknown>>()
export function save(s: StoredSession) {
  const previous = writing.get(s.at) ?? Promise.resolve()
  writing.set(s.at, previous.then(() => sessionDocs?.doc(String(s.at)).set(JSON.parse(JSON.stringify(s)))).catch(() => {}))
}
export async function remove(id: number) {
  await writing.get(id)
  await sessionDocs?.doc(String(id)).delete()
  sessions.delete(id)
}
export function saveLesson(slug: string) {
  if (learned.has(slug)) return
  learned.add(slug)
  lessonDocs?.doc(slug).set({ at: Date.now() }).catch(() => {})
}
export function savePractice(key: string, value: Practice) {
  practiced.set(key, value)
  practiceDocs?.doc(key).set(value).catch(() => {})
}
/** Chỉ lưu khi đã có kết quả. Câu hỏi hỏng thì không cần giữ. */
export function saveAsk(asked: Explanation) {
  if (asked.status === 'done') askDocs?.doc(String(asked.id)).set(JSON.parse(JSON.stringify(asked))).catch(() => {})
}
