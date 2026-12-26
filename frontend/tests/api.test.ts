import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ApiError, request } from '@/api'

const reply = (status: number, body: unknown = {}) => new Response(status === 204 ? null : JSON.stringify(body), { status })
beforeEach(() => void (document.cookie = 'XSRF-TOKEN=abc%3D'))
afterEach(() => vi.unstubAllGlobals())

it('gửi token CSRF đã giải mã khi ghi dữ liệu', async () => {
  const fetch = vi.fn(async (_url: string, _init?: RequestInit) => reply(200, { ok: 1 }))
  vi.stubGlobal('fetch', fetch)
  await request('POST', '/api/x', { a: 1 })
  expect((fetch.mock.calls[0]![1]!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('abc=')
})

it('gặp 419 thì lấy token mới và thử lại một lần', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply(419)).mockResolvedValueOnce(reply(204)).mockResolvedValueOnce(reply(200, { ok: 1 }))
  vi.stubGlobal('fetch', fetch)
  expect(await request('POST', '/api/x')).toEqual({ ok: 1 })
  expect(fetch.mock.calls.map((c) => c[0])).toEqual(['/api/x', '/sanctum/csrf-cookie', '/api/x'])
})

it('đổi lỗi validate và lỗi mạng thành thông báo đọc được', async () => {
  vi.stubGlobal('fetch', async () => reply(422, { errors: { email: ['Email đã dùng.'] } }))
  await expect(request('POST', '/api/x')).rejects.toMatchObject({ message: 'Email đã dùng.', status: 422 })
  vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('x')))
  await expect(request('GET', '/api/x')).rejects.toBeInstanceOf(ApiError)
})

it('phân biệt thao tác quá nhanh với hết lượt AI trong ngày', async () => {
  const limited = (wait: string) => async () => new Response('{}', { status: 429, headers: { 'Retry-After': wait } })
  vi.stubGlobal('fetch', limited('42'))
  await expect(request('POST', '/api/login')).rejects.toMatchObject({ message: 'Bạn thao tác hơi nhanh. Chờ 42 giây rồi thử lại nhé.' })
  vi.stubGlobal('fetch', limited('30000'))
  await expect(request('PUT', '/api/x')).rejects.toThrow('hết lượt AI hôm nay')
})
