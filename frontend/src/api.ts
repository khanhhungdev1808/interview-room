import type { LevelName } from './levels'
import type { BankQuestion, Catalog, Explanation, GlossaryData, InterviewSession, Language, Lesson, LessonGroup, Page, QuizResult, SessionQuestion, Stats, User } from './types'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: Record<string, string[]> = {},
  ) {
    super(message)
  }
}

let onSessionExpired = () => {}
/** Báo cho ứng dụng khi phiên đăng nhập hết hạn giữa chừng. */
export const whenSessionExpires = (callback: () => void) => (onSessionExpired = callback)

const cookie = (name: string) =>
  decodeURIComponent(document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '')

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    // Laravel đặt cookie XSRF-TOKEN; gửi lại qua header để qua bước kiểm tra CSRF.
    if (!cookie('XSRF-TOKEN')) await fetch('/sanctum/csrf-cookie')
    headers['X-XSRF-TOKEN'] = cookie('XSRF-TOKEN')
  }
  return fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}

/** Trần theo phút thì chờ vài chục giây, trần theo ngày thì chờ nhiều giờ. */
const tooMany = (seconds: number) =>
  seconds > 3600
    ? `Bạn đã dùng hết lượt AI hôm nay. Thử lại sau khoảng ${Math.ceil(seconds / 3600)} giờ nhé.`
    : `Bạn thao tác hơi nhanh. Chờ ${seconds || 60} giây rồi thử lại nhé.`

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await send(method, path, body)
    if (response.status === 419) {
      // Token CSRF hết hạn: lấy token mới rồi thử lại đúng một lần.
      await fetch('/sanctum/csrf-cookie')
      response = await send(method, path, body)
    }
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0)
  }
  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))
  if (response.ok) return data as T

  if (response.status === 401) {
    onSessionExpired()
    throw new ApiError('Bạn cần đăng nhập để tiếp tục.', 401)
  }

  const errors: Record<string, string[]> = data.errors ?? {}
  const message =
    response.status === 429
      ? tooMany(Number(response.headers.get('Retry-After')))
      : (Object.values(errors)[0]?.[0] ?? (response.status === 404 ? 'Không tìm thấy nội dung này.' : response.status >= 500 ? 'Máy chủ gặp lỗi. Thử lại sau ít phút.' : (data.message ?? 'Có lỗi xảy ra.')))
  throw new ApiError(message, response.status, errors)
}

const data = async <T>(promise: Promise<{ data: T }>) => (await promise).data
const question = (sessionId: number, questionId: number) => `/api/sessions/${sessionId}/questions/${questionId}`

export interface NewSession {
  source: 'bank' | 'job_description' | 'weak' | 'review'
  level: number
  question_count: number
  language?: Language
  seconds_per_question?: number | null
  track?: string
  job_description?: string
  candidate_background?: string
}

export const api = {
  me: () => data<User>(request('GET', '/api/me')),
  login: (body: object) => data<User>(request('POST', '/api/login', body)),
  register: (body: object) => data<User>(request('POST', '/api/register', body)),
  forgotPassword: (email: string) => request<{ message: string }>('POST', '/api/forgot-password', { email }),
  resetPassword: (body: object) => request<void>('POST', '/api/reset-password', body),
  updateProfile: (name: string) => data<User>(request('PATCH', '/api/me', { name })),
  changePassword: (body: object) => request<void>('PUT', '/api/me/password', body),
  deleteAccount: (current_password: string) => request<void>('DELETE', '/api/me', { current_password }),
  logout: () => request<void>('POST', '/api/logout'),
  catalog: () => data<Catalog>(request('GET', '/api/catalog')),
  lessons: () => data<LessonGroup[]>(request('GET', '/api/lessons')),
  lesson: (slug: string) => data<Lesson>(request('GET', `/api/lessons/${encodeURIComponent(slug)}`)),
  quiz: (slug: string, answers: number[], level: LevelName = 'basic') => data<QuizResult>(request('POST', `/api/lessons/${encodeURIComponent(slug)}/quiz`, { level, answers })),
  practice: (slug: string, id: string, body: { code?: string; solved: boolean }) => request<void>('PUT', `/api/lessons/${encodeURIComponent(slug)}/practice/${encodeURIComponent(id)}`, body),
  glossary: () => data<GlossaryData>(request('GET', '/api/glossary')),
  explanations: (lesson?: string) => data<Explanation[]>(request('GET', `/api/explanations${lesson ? `?lesson=${encodeURIComponent(lesson)}` : ''}`)),
  explain: (body: { lesson?: string; passage?: string; question: string }) => data<Explanation>(request('POST', '/api/explanations', body)),
  explanation: (id: number) => data<Explanation>(request('GET', `/api/explanations/${id}`)),
  stats: () => data<Stats>(request('GET', '/api/stats')),
  sessions: (page = 1) => request<Page<InterviewSession>>('GET', `/api/sessions?page=${page}`),
  session: (id: number) => data<InterviewSession>(request('GET', `/api/sessions/${id}`)),
  createSession: (body: NewSession) => data<InterviewSession>(request('POST', '/api/sessions', body)),
  deleteSession: (id: number) => request<void>('DELETE', `/api/sessions/${id}`),
  complete: (id: number) => data<InterviewSession>(request('POST', `/api/sessions/${id}/complete`)),
  retrySummary: (id: number) => data<InterviewSession>(request('POST', `/api/sessions/${id}/summary`)),
  share: (id: number) => data<InterviewSession>(request('POST', `/api/sessions/${id}/share`)),
  unshare: (id: number) => request<void>('DELETE', `/api/sessions/${id}/share`),
  shared: (token: string) => data<InterviewSession>(request('GET', `/api/shared/${encodeURIComponent(token)}`)),
  bank: (query: Record<string, string>) => request<Page<BankQuestion>>('GET', `/api/admin/questions?${new URLSearchParams(query)}`),
  saveQuestion: ({ id, ...body }: Omit<BankQuestion, 'id'> & { id?: number }) =>
    data<BankQuestion>(id ? request('PUT', `/api/admin/questions/${id}`, body) : request('POST', '/api/admin/questions', body)),
  answer: (sid: number, qid: number, body: { content: string; duration_seconds: number }) =>
    data<SessionQuestion>(request('PUT', `${question(sid, qid)}/answer`, body)),
  skip: (sid: number, qid: number, duration_seconds: number) =>
    data<SessionQuestion>(request('POST', `${question(sid, qid)}/skip`, { duration_seconds })),
  followUp: (sid: number, qid: number, content: string) =>
    data<SessionQuestion>(request('POST', `${question(sid, qid)}/follow-up`, { content })),
}
