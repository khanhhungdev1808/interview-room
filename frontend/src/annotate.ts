import type { Annotation } from './types'

/** lead là vài từ nối đứng ngay trước đoạn được nhận xét, như "còn", không đáng chiếm riêng một dòng. */
export interface Segment { text: string; note?: Annotation; lead?: string }

/** Cắt câu trả lời thành từng đoạn, đoạn nào có nhận xét thì gắn kèm. Nhận xét chồng lên nhau thì bỏ cái sau. */
export function annotate(content: string, notes: Annotation[] = []): Segment[] {
  const found = notes
    .map((note) => ({ note, start: content.indexOf(note.quote) }))
    .filter((f) => f.start >= 0 && f.note.quote)
    .sort((a, b) => a.start - b.start)

  const segments: Segment[] = []
  let at = 0
  const push = (text: string, note?: Annotation) => {
    // Dấu câu ngay sau một nhận xét thuộc về đoạn trước, không để nó mở đầu dòng mới.
    const last = segments[segments.length - 1]
    if (!note && last) {
      const punctuation = /^[^\p{L}\p{N}]*/u.exec(text)![0]
      last.text += punctuation.trimEnd()
      text = text.slice(punctuation.length)
    }
    if (text.trim()) segments.push(note ? { text, note } : { text: text.trim() })
  }
  for (const { note, start } of found) {
    if (start < at) continue
    push(content.slice(at, start))
    push(note.quote, note)
    at = start + note.quote.length
  }
  push(content.slice(at))
  const short = (s?: Segment) => s && !s.note && s.text.split(/\s+/).length <= 2 && !/[.!?…]$/.test(s.text)
  return segments
    .map((s, i) => ({ ...s, text: s.text.trim(), ...(s.note && short(segments[i - 1]) && { lead: segments[i - 1]!.text }) }))
    .filter((s, i) => !(short(s) && segments[i + 1]?.note))
}
