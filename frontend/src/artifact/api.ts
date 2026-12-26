import type { api as serverApi, NewSession } from '../api'
import { levelNames, type DeepLevel, type LevelName } from '../levels'
import type { DeepLesson, Explanation, GlossaryData, InterviewSession, Lesson, LessonGroup, SessionQuestion, Stats } from '../types'
import * as interviewer from './interviewer'
import { asks, learned, loaded, practiced, remove, save, saveAsk, saveLesson, savePractice, sessions, type StoredItem, type StoredSession } from './store'

/** Thay cho src/api.ts khi chạy trong artifact: cùng các hàm, nhưng dữ liệu và luật nghiệp vụ nằm ngay trong trang. */
export type { NewSession }

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly errors: Record<string, string[]> = {}) {
    super(message)
  }
}
export const whenSessionExpires = (_callback: () => void) => {}

interface Question { code: string; track: string; difficulty: number; topic: string; content: string; content_en: string; key_points: string[]; lesson: string | null }
interface RawLesson extends Omit<Lesson, 'related' | 'before' | 'completed' | 'levels' | 'quiz'> { short: string; related: string[]; before: string[]; quiz: { question: string; options: string[]; answer: number; explanation: string }[] }
const [bank] = Object.values(import.meta.glob<Question[]>('../../../backend/database/data/questions.json', { eager: true, import: 'default' })) as [Question[]]
const files = import.meta.glob<{ key: string; label: string; lessons: RawLesson[] }>('../../../backend/resources/lessons/*.json', { eager: true, import: 'default' })
const [words] = Object.values(import.meta.glob<Omit<GlossaryData, 'lessons'>>('../../../backend/resources/glossary.json', { eager: true, import: 'default' })) as [Omit<GlossaryData, 'lessons'>]
const deep = Object.entries(import.meta.glob<Record<string, Omit<DeepLesson, 'quiz' | 'completed'> & Pick<RawLesson, 'quiz'>>>('../../../backend/resources/advanced/*/*.json', { eager: true, import: 'default' }))
/** Phần học sâu của một bài, theo từng mức. */
const deepOf = (slug: string) => deep.flatMap(([path, all]) => (all[slug] ? [[path.split('/').at(-2) as DeepLevel, all[slug]] as const] : []))
/** Mức cơ bản giữ khoá cũ là tên bài, nên tiến độ đã lưu từ trước vẫn đọc được. */
const doneKey = (slug: string, level: LevelName) => (level === 'basic' ? slug : `${slug}.${level}`)
const groups = Object.keys(files).sort().map((name) => files[name]!)
const lessons = groups.flatMap((g) => g.lessons)

const tracks: Record<string, string> = {
  vue: 'Vue', react: 'React', laravel: 'Laravel', spring: 'Spring Boot', sql: 'SQL và database', web: 'Nền tảng web', oop: 'OOP và Java', dsa: 'Cấu trúc dữ liệu và giải thuật',
  git: 'Git và GitHub', devops: 'DevOps', node: 'TypeScript và Node.js', data: 'PostgreSQL và Redis', system: 'Kafka và hệ thống phân tán', ai: 'AI cho lập trình viên', hr: 'Hành vi và HR',
}
const levels: Record<number, string> = { 1: 'Thực tập', 2: 'Fresher', 3: 'Junior', 4: 'Middle' }

const fail = (message: string, status = 422): never => {
  throw new ApiError(message, status)
}
const find = async (id: number) => (await loaded(), sessions.get(id) ?? fail('Không tìm thấy buổi này.', 404))
const isFinal = (i: StoredItem) => i.status === 'graded' || i.status === 'skipped'
const average = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10

/* ---------- Đổi bản lưu sang dạng mà giao diện dùng ---------- */
const toQuestion = (i: StoredItem, position: number): SessionQuestion => ({
  id: position,
  position,
  topic: i.t,
  content: i.q,
  hint: i.p[0] ?? null,
  key_points: isFinal(i) ? i.p : undefined,
  lesson: bank.find((q) => q.code === keyOf(i))?.lesson ?? null,
  answer: i.status
    ? { content: i.a || null, status: i.status, duration_seconds: i.sec ?? 0, score: i.score, feedback: i.feedback ?? null, graded_by: i.by ?? null, revisions: i.revisions ?? [], follow_up: i.follow ?? null }
    : null,
})
const toSession = (s: StoredSession): InterviewSession =>
  structuredClone({
    id: s.at,
    title: s.name,
    level: s.level,
    level_label: levels[s.level] ?? '',
    status: s.status ?? 'completed',
    question_count: s.count ?? s.items.length,
    average_score: s.score,
    language: s.language ?? 'vi',
    seconds_per_question: s.seconds ?? null,
    summary: s.summary ?? null,
    summary_status: s.summaryStatus ?? null,
    share_token: null,
    created_at: new Date(s.at).toISOString(),
    completed_at: s.completedAt ? new Date(s.completedAt).toISOString() : null,
    questions: s.items.map((i, n) => toQuestion(i, n + 1)),
  })

/* ---------- Lịch sử, câu yếu và lịch ôn, tính lại từ các buổi đã xong ---------- */
const completed = () => [...sessions.values()].filter((s) => s.status === 'completed' && s.score !== null).sort((a, b) => (a.completedAt ?? a.at) - (b.completedAt ?? b.at))
const codeOf = new Map(bank.flatMap((q) => [[q.content, q.code], [q.content_en, q.code]]))
const keyOf = (i: StoredItem) => i.code ?? codeOf.get(i.q) ?? i.q

const waits = [1, 3, 7, 16, 35]
const day = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const plusDays = (t: number, n: number) => {
  const d = new Date(t)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Phát lại lịch sử qua các hộp Leitner, cùng luật với ReviewScheduler ở backend. */
function cards() {
  const all = new Map<string, { item: StoredItem; box: number; due: string }>()
  for (const s of completed())
    for (const item of s.items) {
      const score = item.score ?? 0
      const old = all.get(keyOf(item))?.box
      const box = score < 6 ? 0 : score < 8 ? (old ?? 1) : old === undefined ? 2 : Math.min(old + 1, waits.length - 1)
      all.set(keyOf(item), { item, box, due: day(plusDays(s.completedAt ?? s.at, waits[box]!)) })
    }
  return [...all.values()]
}
const due = () => cards().filter((c) => c.due <= day(Date.now())).sort((a, b) => a.box - b.box || a.due.localeCompare(b.due)).map((c) => c.item)
const weak = () => cards().map((c) => c.item).filter((i) => (i.score ?? 0) < 6).sort((a, b) => (a.score ?? 0) - (b.score ?? 0))

function stats(): Stats {
  const done = completed()
  const topics = new Map<string, number[]>()
  const days = new Map<string, number>()
  for (const s of done) {
    const d = day(s.completedAt ?? s.at)
    days.set(d, (days.get(d) ?? 0) + 1)
    for (const i of s.items) topics.set(i.t, [...(topics.get(i.t) ?? []), i.score ?? 0])
  }
  const now = Date.now()
  let streak = 0
  for (let back = days.has(day(now)) ? 0 : 1; days.has(day(plusDays(now, -back))); back++) streak++
  const span = ((new Date(now).getDay() + 6) % 7) + 15 * 7
  return {
    sessions_count: done.length,
    recent_average: done.length ? average(done.slice(-5).map((s) => s.score!)) : null,
    recent: done.slice(-10).map((s) => ({ id: s.at, score: s.score!, completed_at: new Date(s.completedAt ?? s.at).toISOString() })),
    topics: [...topics].map(([topic, xs]) => ({ topic, average: average(xs), total: xs.length })).sort((a, b) => a.average - b.average),
    weak_count: weak().length,
    due_count: due().length,
    activity: {
      streak,
      practiced_today: days.has(day(now)),
      days: Array.from({ length: span + 1 }, (_, i) => day(plusDays(now, i - span))).map((date) => ({ date, count: days.get(date) ?? 0 })),
    },
  }
}

/* ---------- Tạo buổi ---------- */
const blank = (code: string | undefined, t: string, q: string, p: string[]): StoredItem => ({ ...(code && { code }), t, q, p, a: '', score: null })
const fromBank = (q: Question, language: string) => blank(q.code, q.topic, language === 'en' ? q.content_en : q.content, q.key_points)
const again = (i: StoredItem, language: string) => {
  const original = bank.find((q) => q.code === keyOf(i))
  return original ? fromBank(original, language) : blank(undefined, i.t, i.q, i.p)
}

async function createSession(body: NewSession): Promise<InterviewSession> {
  await loaded()
  const language = body.language ?? 'vi'
  const base = { at: Date.now(), level: body.level, score: null, language, seconds: body.seconds_per_question ?? null }
  let session: StoredSession

  if (body.source === 'job_description') {
    session = { ...base, name: body.job_description ? 'Theo tin tuyển dụng' : 'Theo dự án của bạn', status: 'preparing', count: body.question_count, items: [] }
    const target = session
    interviewer.writeQuestions(body.job_description ?? '', body.candidate_background ?? '', levels[body.level]!, body.question_count, language).then(
      (qs) => Object.assign(target, { status: 'in_progress', count: qs.length, items: qs.map((q) => blank(undefined, q.topic, q.content, q.points)) }),
      () => (target.status = 'failed'),
    ).then(() => save(target))
  } else {
    const seen = new Map(cards().map((c) => [keyOf(c.item), c.item.score ?? 0]))
    const items =
      body.source === 'weak' ? weak().map((i) => again(i, language))
      : body.source === 'review' ? due().map((i) => again(i, language))
      : bank
          .filter((q) => q.track === body.track)
          // Hợp cấp độ trước, câu chưa gặp trước, câu từng yếu trước câu từng tốt.
          .map((q) => ({ q, rank: Math.abs(q.difficulty - body.level) + (seen.has(q.code) ? 0.5 + seen.get(q.code)! / 10 : 0) + Math.random() * 0.01 }))
          .sort((a, b) => a.rank - b.rank)
          .slice(0, body.question_count)
          .sort((a, b) => a.q.difficulty - b.q.difficulty)
          .map(({ q }) => fromBank(q, language))
    if (!items.length) fail('Không có câu hỏi nào phù hợp.')
    const name = { weak: 'Ôn câu yếu', review: 'Ôn đến hạn', bank: tracks[body.track ?? ''] ?? 'Luyện tập' }[body.source]
    session = { ...base, name, status: 'in_progress', items: items.slice(0, body.question_count) }
  }
  sessions.set(session.at, session)
  save(session)
  return toSession(session)
}

/* ---------- Trả lời và chấm ---------- */
async function openItem(sid: number, qid: number) {
  const session = await find(sid)
  const item = session.items[qid - 1] ?? fail('Không tìm thấy câu này.', 404)
  return { session, item }
}
function replaceAnswer(session: StoredSession, item: StoredItem, values: Partial<StoredItem>) {
  if (session.status !== 'in_progress') fail('Buổi phỏng vấn này không còn nhận câu trả lời.')
  if (item.status === 'grading') fail('Câu này đang được chấm.')
  const attempt = item.attempt ?? 0
  if (item.status === 'graded') item.revisions = [...(item.revisions ?? []), { attempt, content: item.a, score: item.score ?? 0 }]
  Object.assign(item, { score: null, feedback: null, follow: null, by: undefined, attempt: attempt + 1 }, values)
}

function summarize(s: StoredSession) {
  interviewer.summarize(s.items.map((i) => ({ topic: i.t, question: i.q, score: i.score ?? 0, missing: [...(i.feedback?.wrong ?? []), ...(i.feedback?.missing ?? [])] })), levels[s.level]!).then(
    (summary) => Object.assign(s, { summary, summaryStatus: 'done' }),
    () => (s.summaryStatus = 'failed'),
  ).then(() => save(s))
}

const ok = <T>(value: T) => Promise.resolve(value)
const unavailable = () => Promise.reject(new ApiError('Tính năng này chỉ có ở bản chạy trên máy chủ.', 404))

export const api: typeof serverApi = {
  me: () => ok({ id: 1, name: '', email: '', is_admin: false }),
  login: unavailable, register: unavailable, forgotPassword: unavailable, resetPassword: unavailable, updateProfile: unavailable,
  changePassword: unavailable, deleteAccount: unavailable, logout: unavailable, share: unavailable, unshare: unavailable, shared: unavailable, bank: unavailable, saveQuestion: unavailable,

  catalog: async () => ({
    tracks: Object.entries(tracks).map(([value, label]) => ({ value, label, questions: bank.filter((q) => q.track === value) })),
    levels: Object.entries(levels).map(([value, label]) => ({ value: Number(value), label })),
    ai_enabled: await interviewer.hasAi(),
  }),
  lessons: async () => {
    await loaded()
    return groups.map((g) => ({ ...g, lessons: g.lessons.map((l) => ({ ...l, terms: l.terms.map((t) => `${t.term} ${t.en ?? ''}`.trim()), completed: learned.has(l.slug), levels: levelNames.slice(1).filter((n) => learned.has(doneKey(l.slug, n))) })) })) as LessonGroup[]
  },
  lesson: async (slug) => {
    await loaded()
    const l = lessons.find((x) => x.slug === slug) ?? fail('Không có bài này.', 404)
    const titles = (slugs: string[]) => slugs.map((r) => ({ slug: r, title: lessons.find((x) => x.slug === r)?.title ?? r }))
    const mine = <T extends { id: string }>(list?: T[]) => list?.map((x) => ({ ...x, code: practiced.get(`${slug}.${x.id}`)?.code ?? null, solved: Boolean(practiced.get(`${slug}.${x.id}`)?.solved) }))
    return { ...l, ...(l.tasks && { tasks: mine(l.tasks) }), ...(l.drills && { drills: mine(l.drills) }), related: titles(l.related), before: titles(l.before), completed: learned.has(slug), levels: Object.fromEntries(deepOf(slug).map(([level, d]) => [level, { ...d, completed: learned.has(doneKey(slug, level)) }])) }
  },
  quiz: async (slug, answers, level = 'basic') => {
    const l = lessons.find((x) => x.slug === slug) ?? fail('Không có bài này.', 404)
    const quiz = level === 'basic' ? l.quiz : (deepOf(slug).find(([name]) => name === level)?.[1].quiz ?? fail('Không có bài này.', 404))
    const results = quiz.map((q, i) => ({ correct: answers[i] === q.answer, answer: q.answer, explanation: q.explanation }))
    const score = results.filter((r) => r.correct).length
    if (score === results.length) saveLesson(doneKey(slug, level))
    return { passed: score === results.length, score, results }
  },

  practice: async (slug, id, { code, solved }) => {
    const key = `${slug}.${id}`
    savePractice(key, { ...(code !== undefined && { code }), solved: solved || Boolean(practiced.get(key)?.solved) })
  },

  glossary: async () => ({ ...words, lessons: lessons.map(({ slug, title, what, does, role, terms }) => ({ slug, title, what, does, role, terms, deep_terms: deepOf(slug).flatMap(([, d]) => d.terms) })) }),
  explanations: async (lesson) => (await loaded(), structuredClone([...asks.values()].filter((a) => a.lesson === (lesson ?? null)).slice(-20))),
  explanation: async (id) => structuredClone(asks.get(id) ?? fail('Không tìm thấy câu này.', 404)),
  explain: async ({ lesson, passage, question }) => {
    await loaded()
    const slug = lesson ?? null
    const asked: Explanation = { id: Date.now(), lesson: slug, passage: passage ?? null, question, status: 'pending', answer: null }
    const history = [...asks.values()].filter((a) => a.lesson === slug && a.answer).slice(-3).map((a) => ({ question: a.question, answer: a.answer!.short }))
    asks.set(asked.id, asked)
    interviewer.explain(question, passage ?? '', lessons.find((l) => l.slug === lesson), history).then(
      (answer) => Object.assign(asked, { status: 'done', answer }),
      () => (asked.status = 'failed'),
    ).then(() => saveAsk(asked))
    return structuredClone(asked)
  },

  stats: async () => (await loaded(), stats()),
  sessions: async (page = 1) => {
    await loaded()
    const all = [...sessions.values()].sort((a, b) => b.at - a.at)
    return { data: all.slice((page - 1) * 10, page * 10).map(toSession), meta: { last_page: Math.max(1, Math.ceil(all.length / 10)), total: all.length } }
  },
  session: async (id) => toSession(await find(id)),
  createSession,
  deleteSession: async (id) => {
    await find(id)
    await remove(id).catch(() => fail('Chưa xoá được, bạn thử lại nhé.', 0))
  },

  answer: async (sid, qid, body) => {
    const { session, item } = await openItem(sid, qid)
    replaceAnswer(session, item, { a: body.content, sec: body.duration_seconds, status: 'grading' })
    save(session)
    interviewer.grade(item.q, item.p, body.content, levels[session.level]!, session.language ?? 'vi').then(
      (g) => Object.assign(item, { status: 'graded', score: g.score, feedback: g.feedback, by: g.by, follow: g.followUp ? { question: g.followUp, answer: null, comment: null, status: null } : null }),
      () => (item.status = 'failed'),
    ).then(() => save(session))
    return structuredClone(toQuestion(item, qid))
  },
  skip: async (sid, qid, sec) => {
    const { session, item } = await openItem(sid, qid)
    replaceAnswer(session, item, { a: '', sec, status: 'skipped', score: 0 })
    save(session)
    return structuredClone(toQuestion(item, qid))
  },
  followUp: async (sid, qid, content) => {
    const { session, item } = await openItem(sid, qid)
    const follow = item.follow ?? fail('Câu này chưa có câu hỏi thêm.')
    Object.assign(follow, { answer: content, status: 'grading' })
    interviewer.commentFollowUp(item.q, follow.question, content, levels[session.level]!).then(
      (comment) => Object.assign(follow, { comment, status: 'done' }),
      () => (follow.status = 'failed'),
    ).then(() => save(session))
    return structuredClone(toQuestion(item, qid))
  },
  complete: async (id) => {
    const s = await find(id)
    if (s.status === 'completed') return toSession(s)
    if (!s.items.length || !s.items.every(isFinal)) fail('Còn câu chưa trả lời hoặc chưa chấm xong.')
    const answered = s.items.some((i) => i.status === 'graded')
    const pending = answered && (await interviewer.hasAi())
    Object.assign(s, { status: 'completed', completedAt: Date.now(), score: average(s.items.map((i) => i.score ?? 0)), summaryStatus: pending ? 'pending' : null })
    save(s)
    if (pending) summarize(s)
    return toSession(s)
  },
  retrySummary: async (id) => {
    const s = await find(id)
    if (s.summaryStatus === 'failed') {
      s.summaryStatus = 'pending'
      summarize(s)
    }
    return toSession(s)
  },
}
