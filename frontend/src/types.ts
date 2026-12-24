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
  answer: Answer | null
}

export interface Summary { overview: string; strengths: string[]; priorities: { topic: string; action: string }[] }

export interface InterviewSession {
  id: number
  title: string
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
  lessons: { slug: string; title: string; short: string; priority: 1 | 2 | 3; track: string; what: string; terms: string[]; related: string[]; completed: boolean }[]
}

export interface Lesson {
  slug: string
  title: string
  priority: 1 | 2 | 3
  track: string
  what: string
  does: string
  role: string
  code: { language: string; text: string } | null
  terms: { term: string; meaning: string }[]
  caution: string
  exercise: string
  quiz: { question: string; options: string[] }[]
  related: { slug: string; title: string }[]
  completed: boolean
}

export interface QuizResult {
  passed: boolean
  score: number
  results: { correct: boolean; answer: number; explanation: string }[]
}
