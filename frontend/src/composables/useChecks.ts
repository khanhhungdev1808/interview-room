import { computed, ref } from 'vue'

const read = (): Record<string, number[]> => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('viec') ?? '{}')
    if (!saved || typeof saved !== 'object') return {}
    return Object.fromEntries(Object.entries(saved).filter(([, list]) => Array.isArray(list) && list.every(Number.isInteger)))
  } catch {
    return {}
  }
}

/** Tiêu chí đã đạt của việc tự làm. Việc kéo dài nhiều ngày nên phải nhớ lại được trên máy này. */
export function useChecks(key: () => string) {
  const all = ref(read())
  return computed({
    get: () => all.value[key()] ?? [],
    set: (list: number[]) => {
      all.value = { ...read(), [key()]: list }
      try {
        localStorage.setItem('viec', JSON.stringify(all.value))
      } catch {
        /* Trình duyệt chặn lưu thì vẫn tích được trong lần mở này. */
      }
    },
  })
}
