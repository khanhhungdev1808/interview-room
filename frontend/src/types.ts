import type { DeepLevel } from './levels'

export type Language = 'vi' | 'en'

export interface User { id: number; name: string; email: string; is_admin: boolean }

export interface Catalog {
  tracks: { value: string; label: string; questions: { topic: string; content: string; content_en: string | null }[] }[]
  levels: { value: number; label: string }[]
  ai_enabled: boolean
}

export interface Annotation { quote: string; kind: 'good' | 'wrong' | 'unclear'; comment: string; fix: string }

export interface Feedback { verdict: string; good: string[]; missing: string[]; wrong: string[]; model_answer: string; english?: string[]; annotations?: Annotation[] }

export interface FollowUp {
  question: string
  answer: string | null
  comment: string | null
  status: 'grading' | 'done' | 'failed' | null
}

export interface Answer {
  content: string | null
  status: 'grading' | 'graded' | 'skipped' | 'failed'
  duration_seconds: number
  score: number | null
  feedback: Feedback | null
  graded_by: string | null
  revisions?: { attempt: number; content: string; score: number }[]
  follow_up: FollowUp | null
}

export interface SessionQuestion {
  id: number
  position: number
  topic: string
  content: string
  hint: string | null
  key_points?: string[]
  lesson?: string | null
  answer: Answer | null
}

export interface Summary { overview: string; strengths: string[]; priorities: { topic: string; action: string }[] }

export interface InterviewSession {
  id: number
  title: string
  level: number
  level_label: string
  status: 'preparing' | 'in_progress' | 'completed' | 'failed'
  question_count: number
  average_score: number | null
  language: Language
  seconds_per_question: number | null
  summary: Summary | null
  summary_status: 'pending' | 'done' | 'failed' | null
  share_token: string | null
  created_at: string
  completed_at: string | null
  questions?: SessionQuestion[]
}

export interface Stats {
  sessions_count: number
  recent_average: number | null
  recent: { id: number; score: number; completed_at: string }[]
  topics: { topic: string; average: number; total: number }[]
  weak_count: number
  due_count: number
  activity: { streak: number; practiced_today: boolean; days: { date: string; count: number }[] }
}

export interface BankQuestion {
  id: number
  track: string
  difficulty: number
  topic: string
  content: string
  content_en: string | null
  key_points: string[]
  is_active: boolean
}

export interface Page<T> { data: T[]; meta: { last_page: number; total: number } }

export interface LessonGroup {
  key: string
  label: string
  lessons: { slug: string; title: string; short: string; priority: 1 | 2 | 3; track: string; what: string; terms: string[]; related: string[]; completed: boolean; /** Các mức nâng cao đã xong. */ levels: string[] }[]
}

export interface LessonTerm {
  term: string
  en?: string
  meaning: string
  example: string
  does?: string
  role?: string
  /** Những bài khác mà từ này cũng mang đúng nghĩa đó. */
  near?: string[]
}

export interface Lesson {
  slug: string
  title: string
  priority: 1 | 2 | 3
  track: string
  what: string
  simple: string
  does: string
  role: string
  /** Cách nói lại với người trong ngành. */
  say: { vi: string; en: string }
  steps: string[]
  code: { language: string; text: string; notes: { line: number; text: string }[] } | null
  terms: LessonTerm[]
  /** Những phần đào sâu mà phỏng vấn hay hỏi tới. */
  parts?: { title: string; text: string; code?: { language: string; text: string } }[]
  caution: string
  exercise: string
  tasks?: Task[]
  drills?: Drill[]
  quiz: { question: string; options: string[] }[]
  related: { slug: string; title: string }[]
  before: { slug: string; title: string }[]
  completed: boolean
  levels: Partial<Record<DeepLevel, DeepLesson>>
}

/** Phần học sâu của một bài ở mức Junior hoặc Middle. */
export interface DeepLesson {
  goal: string
  parts: { title: string; text: string; code?: { language: string; text: string } }[]
  case: { title: string; situation: string; steps: string[] }
  /** Việc tự làm để biến kiến thức thành tay nghề, kèm tiêu chí tự kiểm tra. */
  task: { title: string; text: string; checks: string[] }
  questions: { question: string; answer: string }[]
  /** Từ mới gặp ở mức này. */
  terms: { term: string; meaning: string }[]
  quiz: { question: string; options: string[] }[]
  completed: boolean
}

/** Bài viết code, chạy và chấm ngay trong trình duyệt. */
export interface Task {
  id: string
  title: string
  text: string
  /** Tên hàm phải viết. */
  fn: string
  starter: string
  tests: TaskTest[]
  hints: string[]
  solution: string
  why: string
  /** Cách dựng tham số: danh sách liên kết hoặc cây từ mảng. */
  args?: ('list' | 'tree' | 'raw')[]
  returns?: 'list'
  /** Kết quả là tập các nhóm, không xét thứ tự. */
  unordered?: boolean
  /** Bài yêu cầu không sửa dữ liệu vào. */
  frozen?: boolean
  code?: string | null
  solved?: boolean
}
/** make là biểu thức tạo tham số cho test dữ liệu lớn, khỏi phải lưu cả mảng. */
export interface TaskTest { args?: unknown[]; make?: string; expected?: unknown; expect?: string; label?: string }

/** Bài tập gõ lệnh Git. Đạt khi lịch sử có cùng hình dạng với lời giải. */
export interface Drill { id: string; title: string; text: string; setup: string[]; solution: string[]; also?: string[][]; hints: string[]; why: string; solved?: boolean }

export interface QuizResult {
  passed: boolean
  score: number
  results: { correct: boolean; answer: number; explanation: string }[]
}

export interface GlossaryData {
  terms: {
    term: string; en?: string; aliases: string[]; what: string; does: string; role: string
    /** Bài học nói kỹ hơn về từ này. */
    more?: string
    /** Từ nhiều nghĩa thì chỉ nhận ra trong những bài này. */
    in?: string[]
    /** Từ phổ thông: tra được trong ô Tìm nhưng không gạch chân trong bài, để trang không rối. */
    plain?: boolean
  }[]
  /** Những cách gọi khác nhau của từng bài. */
  names: Record<string, string[]>
  /** Thuật ngữ trong bài đủ riêng để nhận ra ở mọi nơi. */
  everywhere: string[]
  lessons: { slug: string; title: string; what: string; does: string; role: string; terms: LessonTerm[]; deep_terms?: { term: string; meaning: string }[] }[]
}

export interface Explanation {
  id: number
  lesson: string | null
  passage: string | null
  question: string
  status: 'pending' | 'done' | 'failed'
  answer: { short: string; detail: string; example: string; next: string[] } | null
}
