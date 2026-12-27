import type { LessonGroup } from './types'
import type { LessonSummary } from './metro'

/** Lộ trình theo nghề: cùng các bài trên bản đồ, xếp lại theo thứ tự nên học. "all" là đi tự do như bản đồ gốc. */
export const roadNames = { all: 'Tất cả các bài', backend: 'Backend', frontend: 'Frontend', fullstack: 'Full-stack' } as const
export type RoadName = keyof typeof roadNames
export const roadOptions = (Object.keys(roadNames) as RoadName[]).map((value) => ({ value, label: roadNames[value] }))
export const toRoad = (value: unknown): RoadName => (typeof value === 'string' && Object.hasOwn(roadNames, value) ? (value as RoadName) : 'all')

/** Đi làm chỉ cần giỏi một ngôn ngữ trước, nên người học chọn một, các ngôn ngữ còn lại không nằm trong lộ trình. */
export const backends = {
  laravel: { label: 'PHP và Laravel', language: ['php'], framework: ['laravel'] },
  spring: { label: 'Java và Spring Boot', language: ['java'], framework: ['spring-boot'] },
  node: { label: 'TypeScript và Node.js', language: ['javascript', 'typescript'], framework: ['nodejs'] },
  dotnet: { label: 'C# và ASP.NET Core', language: ['csharp'], framework: ['aspnet-core'] },
  python: { label: 'Python và FastAPI', language: ['python'], framework: ['fastapi'] },
  go: { label: 'Go', language: ['go-rust'], framework: [] },
} as const
export const frontends = {
  vue: { label: 'Vue', lessons: ['vue'] },
  react: { label: 'React và Next.js', lessons: ['react', 'nextjs'] },
  angular: { label: 'Angular', lessons: ['angular'] },
} as const
export interface RoadChoice { road: string; back: string; front: string }
export interface Stage { title: string; lessons: LessonSummary[] }

const pick = <T extends object>(table: T, key: string): T[keyof T] => (Object.hasOwn(table, key) ? table[key as keyof T] : Object.values(table)[0])

const git = ['git', 'github-repo', 'git-branch', 'git-conflict']
const algorithms = ['data-structures', 'array-string', 'hash-table', 'stack-queue', 'recursion', 'binary-search', 'sorting']

/** Từng chặng gồm tên và các bài, bài cần biết trước luôn đứng trước. */
export function stageSlugs(choice: RoadChoice): { title: string; slugs: string[] }[] {
  const { language, framework } = pick(backends, choice.back)
  const front = [...pick(frontends, choice.front).lessons]
  const ai = { title: 'Làm việc với AI', slugs: ['ai-coding', 'llm-api', 'rag', 'ai-agent'] }
  const plans: Record<Exclude<RoadName, 'all'>, { title: string; slugs: string[] }[]> = {
    backend: [
      { title: 'Ngôn ngữ và công cụ hằng ngày', slugs: ['http', 'oop', ...language, ...git, 'git-undo', 'linux', 'vscode'] },
      { title: 'Cấu trúc dữ liệu và giải thuật', slugs: [...algorithms, 'linked-list', 'tree-heap'] },
      { title: 'Web và API', slugs: ['rest', ...framework, 'auth'] },
      { title: 'Cơ sở dữ liệu', slugs: ['sql', 'postgresql', 'index', 'transaction', 'redis', 'mongodb'] },
      { title: 'Viết code người khác đọc được', slugs: ['clean-code', 'architecture', 'design-pattern', 'testing', 'pull-request'] },
      { title: 'Đưa lên máy chủ', slugs: ['docker', 'nginx', 'github-actions', 'cicd', 'aws'] },
      { title: 'Khi hệ thống lớn dần', slugs: ['cache', 'message-queue', 'kafka', 'microservices', 'system-design'] },
      { title: 'Vận hành và bảo mật', slugs: ['web-security', 'monitoring'] },
      ai,
    ],
    frontend: [
      { title: 'Trang web đầu tiên', slugs: ['html-css', 'http', 'javascript', 'vscode'] },
      { title: 'Git và làm việc nhóm', slugs: [...git, 'pull-request'] },
      { title: 'TypeScript và framework', slugs: ['typescript', ...front] },
      { title: 'Nói chuyện với backend', slugs: ['rest', 'auth', 'websocket', 'graphql'] },
      { title: 'Giải thuật đủ để phỏng vấn', slugs: algorithms },
      { title: 'Chất lượng và bảo mật', slugs: ['oop', 'clean-code', 'testing', 'web-security', 'design-pattern'] },
      { title: 'Đưa lên mạng', slugs: ['linux', 'docker', 'nginx', 'github-actions', 'cicd'] },
      { title: ai.title, slugs: ['ai-coding', 'llm-api'] },
    ],
    fullstack: [
      { title: 'Trang web đầu tiên', slugs: ['html-css', 'http', 'javascript', ...git, 'vscode'] },
      { title: 'Giao diện', slugs: ['typescript', ...front] },
      { title: 'Backend và API', slugs: ['oop', ...language, 'rest', ...framework, 'auth'] },
      { title: 'Giải thuật đủ để phỏng vấn', slugs: algorithms },
      { title: 'Cơ sở dữ liệu', slugs: ['sql', 'postgresql', 'index', 'transaction', 'redis'] },
      { title: 'Viết code người khác đọc được', slugs: ['clean-code', 'architecture', 'design-pattern', 'testing', 'pull-request', 'web-security'] },
      { title: 'Đưa lên máy chủ', slugs: ['linux', 'docker', 'nginx', 'github-actions', 'cicd', 'aws'] },
      { title: 'Khi hệ thống lớn dần', slugs: ['cache', 'message-queue', 'kafka', 'microservices', 'monitoring', 'system-design'] },
      ai,
    ],
  }
  const road = toRoad(choice.road)
  if (road === 'all') return []
  // Chọn Node.js thì JavaScript đã học ở chặng giao diện, không học lại.
  const seen = new Set<string>()
  return plans[road].map((s) => ({ ...s, slugs: s.slugs.filter((slug) => !seen.has(slug) && seen.add(slug)) })).filter((s) => s.slugs.length)
}

/** Các chặng kèm bài thật, để biết bài nào đã qua. Đi tự do thì không có chặng nào. */
export function stagesOf(groups: LessonGroup[], choice: RoadChoice): Stage[] {
  const bySlug = new Map(groups.flatMap((g) => g.lessons).map((l) => [l.slug, l]))
  return stageSlugs(choice)
    .map(({ title, slugs }) => ({ title, lessons: slugs.flatMap((s) => bySlug.get(s) ?? []) }))
    .filter((s) => s.lessons.length)
}
export const usesBackend = (road: string) => road === 'backend' || road === 'fullstack'
export const usesFrontend = (road: string) => road === 'frontend' || road === 'fullstack'
