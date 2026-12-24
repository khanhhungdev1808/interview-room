export interface User { id: number; name: string; email: string }

export interface Catalog {
  tracks: { value: string; label: string; questions: { topic: string; content: string }[] }[]
  levels: { value: number; label: string }[]
  ai_enabled: boolean
}

export interface Feedback { verdict: string; good: string[]; missing: string[]; wrong: string[]; model_answer: string }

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

export interface InterviewSession {
  id: number
  title: string
  level_label: string
  status: 'preparing' | 'in_progress' | 'completed' | 'failed'
  question_count: number
  average_score: number | null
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
}
