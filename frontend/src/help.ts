import { reactive } from 'vue'
import type { Entry } from './glossary'

/** Chỗ người học đang hỏi. about là tên ngắn của chỗ đó để hiện ở đầu bảng trợ giảng. */
export interface Asking { lesson?: string; passage: string; about: string }

export const help = reactive({
  term: null as { entry: Entry; lesson?: string; at?: DOMRect } | null,
  tutor: null as Asking | null,
  /** Địa chỉ buổi phỏng vấn vừa rời đi để học một từ, bài học dùng nó làm lối quay lại. */
  from: null as string | null,
  at: null as { session: number; question: number } | null,
})

let opener: HTMLElement | null = null
const remember = () => (opener = document.activeElement as HTMLElement | null)

export function showTerm(entry: Entry, lesson?: string, at?: DOMRect) {
  remember()
  help.term = { entry, lesson, at }
}
export function askTutor(asking: Asking) {
  if (!help.term) remember()
  help.term = null
  // Giới hạn của máy chủ là 2000 ký tự.
  help.tutor = { ...asking, passage: asking.passage.slice(0, 2000) }
}
/** Đóng lại thì trả con trỏ về đúng chỗ vừa bấm. */
export function closeHelp() {
  help.term = null
  help.tutor = null
  opener?.focus?.({ preventScroll: true })
}
