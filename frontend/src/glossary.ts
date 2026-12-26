import { shallowRef } from 'vue'
import { api } from './api'
import type { GlossaryData } from './types'

/** Một mục giải thích. example chỉ có ở thuật ngữ riêng của từng bài. */
export interface Entry { term: string; /** Tên gốc, ví dụ "foreign key" của "Khoá ngoại". */ en?: string; what: string; does?: string; role?: string; example?: string; lesson?: { slug: string; title: string }; /** Bài nói kỹ hơn, với thuật ngữ nền. */ more?: { slug: string; title: string } }
interface Known { entry: Entry; /** Từ quá chung như "State", hoặc nhiều nghĩa như "commit", chỉ được nhận ra trong những bài này. */ only?: string[]; /** Tên của chính bài này. */ title?: string }
export interface Part { text: string; entry?: Entry }
export interface Glossary { words: Map<string, Known[]>; pattern: RegExp; lessons: Map<string, string>; entries: Entry[] }

export function buildGlossary(data: GlossaryData): Glossary {
  const words = new Map<string, Known[]>()
  const entries: Entry[] = []
  const add = (word: string, known: Known) => words.set(word.toLowerCase(), [...(words.get(word.toLowerCase()) ?? []), known])

  const everywhere = new Set(data.everywhere)
  for (const { slug, title, what, does, role, terms, deep_terms = [] } of data.lessons) {
    const lesson = { slug, title }
    const main = { term: title, what, does, role, lesson }
    entries.push(main)
    for (const name of data.names[slug] ?? []) add(name, { entry: main, title: slug })
    for (const t of terms) {
      const entry = { term: t.term, en: t.en, what: t.meaning, example: t.example, does: t.does, role: t.role, lesson }
      entries.push(entry)
      // "Cache hit, miss" là hai từ trong một mục.
      for (const word of [...t.term.split(', '), ...(t.en ? [t.en] : [])]) add(word, { entry, only: everywhere.has(t.term) ? undefined : [slug, ...(t.near ?? [])] })
    }
    // Từ của phần học sâu chỉ có nghĩa đó trong chính bài này.
    for (const t of deep_terms) {
      const entry = { term: t.term, what: t.meaning, lesson }
      if (!entries.some((e) => e.term.toLowerCase() === t.term.toLowerCase())) entries.push(entry)
      add(t.term, { entry, only: [slug] })
    }
  }
  const lessons = new Map(data.lessons.map((l) => [l.slug, l.title]))
  for (const { aliases, more, plain, in: only, ...rest } of data.terms) {
    const entry: Entry = { ...rest, more: more ? { slug: more, title: lessons.get(more)! } : undefined }
    entries.push(entry)
    if (plain) continue
    for (const word of new Set([entry.term, ...(entry.en ? [entry.en] : []), ...aliases])) add(word, { entry, only })
  }

  // Từ dài xếp trước để "bất đồng bộ" không bị cắt thành "đồng bộ".
  const escaped = [...words.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return {
    words,
    entries,
    lessons,
    // Bỏ qua tên file và lệnh như index.php, vue-tsc.
    pattern: new RegExp(`(?<![\\p{L}\\p{N}_./-])(?:${escaped.join('|')})(?![\\p{L}\\p{N}_]|[.-]\\p{L})`, 'giu'),
  }
}

function lookUp(glossary: Glossary, word: string, lesson?: string): Entry | undefined {
  const known = (glossary.words.get(word.toLowerCase()) ?? []).filter((k) => k.title !== lesson || !lesson)
  // Cùng một từ có thể mang nghĩa khác nhau, nên ưu tiên nghĩa trong bài đang đọc.
  return (known.find((k) => lesson && k.entry.lesson?.slug === lesson) ?? known.find((k) => lesson && k.only?.includes(lesson)) ?? known.find((k) => !k.only))?.entry
}

/** Cắt đoạn chữ, tách riêng thuật ngữ. Mỗi mục chỉ nhận lần đầu (theo seen) để trang không đầy gạch chân. */
export function split(glossary: Glossary | null, text: string, lesson?: string, seen = new Set<Entry>()): Part[] {
  if (!glossary) return [{ text }]
  const parts: Part[] = []
  let at = 0
  for (const match of text.matchAll(glossary.pattern)) {
    const entry = lookUp(glossary, match[0], lesson)
    if (!entry || seen.has(entry)) continue
    seen.add(entry)
    if (match.index > at) parts.push({ text: text.slice(at, match.index) })
    parts.push({ text: match[0], entry })
    at = match.index + match[0].length
  }
  if (at < text.length) parts.push({ text: text.slice(at) })
  return parts
}

/** Câu do AI soạn không gắn sẵn bài, nên đoán theo tên công nghệ được nhắc tới đầu tiên. */
export function guessLesson(glossary: Glossary | null, text: string): string | undefined {
  if (!glossary) return undefined
  for (const match of text.matchAll(glossary.pattern)) {
    const slug = glossary.words.get(match[0].toLowerCase())?.find((k) => !k.only)?.entry.lesson?.slug
    if (slug) return slug
  }
  return undefined
}

export const glossary = shallowRef<Glossary | null>(null)
let loading: Promise<void> | null = null
/** Tải một lần khi cần. Tải hỏng thì chữ vẫn hiện bình thường, chỉ không bấm được. */
export const loadGlossary = () =>
  (loading ??= api.glossary().then(
    (data) => void (glossary.value = buildGlossary(data)),
    () => void (loading = null),
  ))
