import type { LessonGroup } from './types'

/** Ba mức của mỗi bài. Mức cơ bản là phần đầu bài, hai mức sau đi sâu hơn và có bài kiểm tra riêng. */
export const levelNames = ['basic', 'junior', 'middle'] as const
export type LevelName = (typeof levelNames)[number]
export type DeepLevel = Exclude<LevelName, 'basic'>

/** interview là cấp độ phỏng vấn nên luyện sau khi học xong mức đó. */
export const levels: Record<LevelName, { label: string; aim: string; interview: number }> = {
  basic: { label: 'Cơ bản', aim: 'Đủ để đi thực tập và phỏng vấn Fresher', interview: 2 },
  junior: { label: 'Junior', aim: 'Hiểu vì sao, xử lý được tình huống khi đi làm', interview: 3 },
  middle: { label: 'Middle', aim: 'Tự thiết kế, cân nhắc đánh đổi và vận hành thật', interview: 4 },
}
export const levelOptions = levelNames.map((value) => ({ value, label: levels[value].label }))

/** Trả lời yếu ở buổi cấp nào thì xem lại đúng mức đó của bài. */
export const levelOfInterview = (level?: number): LevelName => (level === 4 ? 'middle' : level === 3 ? 'junior' : 'basic')
export const toLevel = (value: unknown): LevelName => levelNames.find((l) => l === value) ?? 'basic'
export const levelAfter = (level: LevelName) => levelNames[levelNames.indexOf(level) + 1] as DeepLevel | undefined
export const lessonLink = (slug: string, level: LevelName = 'basic') => ({ path: `/hoc/${slug}`, query: level === 'basic' ? {} : { muc: level } })
/** Đánh dấu "đã xong" theo mức đang học, để bản đồ và ga tiếp theo dùng chung một cách tính. */
export const atLevel = (groups: LessonGroup[], level: LevelName): LessonGroup[] =>
  level === 'basic' ? groups : groups.map((g) => ({ ...g, lessons: g.lessons.map((l) => ({ ...l, completed: l.levels.includes(level) })) }))
