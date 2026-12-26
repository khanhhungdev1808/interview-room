import { ref, watch } from 'vue'

/* Trình duyệt có thể chặn lưu trữ (chế độ riêng tư, đầy bộ nhớ). Khi đó chỉ mất phần nháp, mọi thứ khác vẫn chạy. */
const quietly = <T>(work: () => T): T | null => {
  try {
    return work()
  } catch {
    return null
  }
}

export const readDraft = (key: string) => quietly(() => localStorage.getItem(key))
/** Nháp rỗng thì xoá luôn. */
export const writeDraft = (key: string, value: string) => void quietly(() => (value ? localStorage.setItem(key, value) : localStorage.removeItem(key)))
export const clearDraft = (key: string) => writeDraft(key, '')

/** Ô nhập tự lưu nháp vào trình duyệt, để tải lại trang không mất bài đang viết. */
export function useDraft(key: string, initial = '') {
  const text = ref(readDraft(key) ?? initial)
  watch(text, (value) => writeDraft(key, value), { flush: 'sync' })
  return text
}

/** Đăng xuất thì dọn hết bài nháp và tin tuyển dụng, để người dùng chung máy sau đó không đọc được. */
export const clearAllDrafts = () => void quietly(() => Object.keys(localStorage).filter((key) => key.startsWith('draft:')).forEach((key) => localStorage.removeItem(key)))

const OWNER = 'last-user'
/** Người vừa vào khác người dùng máy này lần trước thì dọn nháp của người trước, kể cả khi họ chưa bấm đăng xuất. */
export function claimDrafts(userId: number) {
  const before = readDraft(OWNER)
  if (before && before !== String(userId)) clearAllDrafts()
  writeDraft(OWNER, String(userId))
}
