export const score = (value: number | null) => (value === null ? '-' : String(value).replace('.', ','))
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
export const day = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })
export const dateTime = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra.')
