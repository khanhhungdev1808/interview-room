import { ref, watch } from 'vue'

/** Ô nhập tự lưu nháp vào trình duyệt, để tải lại trang không mất bài đang viết. */
export function useDraft(key: string, initial = '') {
  const read = () => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  const text = ref(read() ?? initial)
  watch(text, (value) => {
    try {
      if (value) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
    } catch {
      /* Trình duyệt chặn lưu trữ thì chỉ mất phần nháp. */
    }
  }, { flush: 'sync' })
  return text
}

export function clearDraft(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* Không có gì để xoá. */
  }
}
