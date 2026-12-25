import { reactive } from 'vue'
import type { Entry } from './glossary'

/**
 * Chỗ người học đang hỏi. about là tên ngắn của chỗ đó để hiện ở đầu bảng trợ giảng.
 * kind: code là đoạn code trong bài, mine là bài người học đang làm dở. Bỏ trống thì là chữ thường.
 */
export interface Asking { lesson?: string; passage: string; about: string; kind?: 'code' | 'mine' }

/** Câu gợi ý lúc mới mở. Viết sẵn để hiện ngay và không tốn lượt gọi AI. */
export function firstIdeas({ passage, kind }: Pick<Asking, 'passage' | 'kind'>): string[] {
  if (kind === 'mine') return ['Mình đang sai ở đâu?', 'Gợi ý bước tiếp theo, đừng đưa đáp án', 'Giải thích đề bài đơn giản hơn']
  const picked = passage.trim()
  const word = picked.length <= 40 && picked.split(/\s+/).length <= 4 && !/[\n.,;:!?{}=]/.test(picked)
  if (picked && word) return [`“${picked}” là gì?`, 'Nó dùng để làm gì trong web thật?', 'Phỏng vấn hay hỏi gì về nó?']
  if (kind === 'code') return ['Giải thích từng dòng giúp mình', 'Bỏ bớt một dòng thì chuyện gì xảy ra?', 'Khi nào thì viết theo cách này?']
  return ['Giải thích đoạn này đơn giản hơn', 'Cho mình ví dụ trong một web thật', 'Vì sao lại như vậy?']
}

/** back là từ vừa xem trước đó, khi bấm tiếp vào một từ nằm trong thẻ. */
interface Term { entry: Entry; lesson?: string; at?: DOMRect; back?: Term }

export const help = reactive({
  term: null as Term | null,
  tutor: null as Asking | null,
  /** Địa chỉ buổi phỏng vấn vừa rời đi để học một từ, bài học dùng nó làm lối quay lại. */
  from: null as string | null,
  at: null as { session: number; question: number } | null,
})

let opener: HTMLElement | null = null
const remember = () => (opener = document.activeElement as HTMLElement | null)

export function showTerm(entry: Entry, lesson?: string, at?: DOMRect) {
  if (!help.term) remember()
  help.term = help.term ? { entry, lesson, at: help.term.at, back: help.term } : { entry, lesson, at }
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
