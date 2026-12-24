import type { Catalog, InterviewSession, SessionQuestion, Stats, User } from './types'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: Record<string, string[]> = {},
  ) {
    super(message)
  }
}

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

  const errors: Record<string, string[]> = data.errors ?? {}
  const message =
    response.status === 429
      ? 'Bạn thao tác hơi nhanh hoặc đã hết lượt chấm hôm nay. Thử lại sau nhé.'
      : (Object.values(errors)[0]?.[0] ?? (response.status >= 500 ? 'Máy chủ gặp lỗi. Thử lại sau ít phút.' : (data.message ?? 'Có lỗi xảy ra.')))
  throw new ApiError(message, response.status, errors)
}

const data = async <T>(promise: Promise<{ data: T }>) => (await promise).data
const question = (sessionId: number, questionId: number) => `/api/sessions/${sessionId}/questions/${questionId}`

export interface NewSession {
  source: 'bank' | 'job_description' | 'weak'
  level: number
  question_count: number
  track?: string
  job_description?: string
}

export const api = {
  me: () => data<User>(request('GET', '/api/me')),
  login: (body: object) => data<User>(request('POST', '/api/login', body)),
  register: (body: object) => data<User>(request('POST', '/api/register', body)),
  logout: () => request<void>('POST', '/api/logout'),
  catalog: () => data<Catalog>(request('GET', '/api/catalog')),
  stats: () => data<Stats>(request('GET', '/api/stats')),
  sessions: (page = 1) => request<{ data: InterviewSession[]; meta: { last_page: number } }>('GET', `/api/sessions?page=${page}`),
  session: (id: number) => data<InterviewSession>(request('GET', `/api/sessions/${id}`)),
  createSession: (body: NewSession) => data<InterviewSession>(request('POST', '/api/sessions', body)),
  deleteSession: (id: number) => request<void>('DELETE', `/api/sessions/${id}`),
  complete: (id: number) => data<InterviewSession>(request('POST', `/api/sessions/${id}/complete`)),
  answer: (sid: number, qid: number, body: { content: string; duration_seconds: number }) =>
    data<SessionQuestion>(request('PUT', `${question(sid, qid)}/answer`, body)),
  skip: (sid: number, qid: number, duration_seconds: number) =>
    data<SessionQuestion>(request('POST', `${question(sid, qid)}/skip`, { duration_seconds })),
  followUp: (sid: number, qid: number, content: string) =>
    data<SessionQuestion>(request('POST', `${question(sid, qid)}/follow-up`, { content })),
}
