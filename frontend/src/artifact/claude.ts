/** Phần môi trường artifact mà ứng dụng dùng tới. */
export interface Doc<T> { id: string; data(): T | undefined }
export interface Collection<T> {
  doc(id: string): { set(value: T): Promise<unknown>; delete(): Promise<unknown> }
  get(): Promise<{ docs: Doc<T>[] }>
}
interface Capabilities {
  sample: (prompt: string, options?: { cache?: boolean; signal?: AbortSignal }) => Promise<{ text: string }>
  db: { collection<T>(path: string): Collection<T> }
  user: { id(): Promise<string | null> }
  dictation: {
    start(): Promise<unknown>
    stop(): Promise<unknown>
    onPartial(callback: (e: { text: string }) => void): void
    onFinal(callback: (e: { text: string }) => void): void
    onState(callback: (e: { state: string }) => void): void
  }
}
type Use = <K extends keyof Capabilities>(name: K) => Promise<Capabilities[K] | null>

/** Trả về null khi khả năng này không có, không bao giờ ném lỗi. */
export const use: Use = async (name) => {
  const claude = (window as unknown as { claude?: { use?: Use } }).claude
  return (await claude?.use?.(name).catch(() => null)) ?? null
}
