import { reactive, watch } from 'vue'

/** Lựa chọn được nhớ lại cho lần sau. Chỉ nhận khoá và kiểu dữ liệu đã biết. */
export function useStored<T extends Record<string, string | number>>(key: string, defaults: T): T {
  const value = reactive({ ...defaults }) as T
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    for (const k in defaults) if (typeof saved[k] === typeof defaults[k]) value[k] = saved[k]
  } catch {
    /* Dữ liệu hỏng hoặc bị chặn lưu trữ thì dùng mặc định. */
  }
  watch(value, () => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* Không lưu được cũng không ảnh hưởng buổi luyện. */
    }
  })
  return value
}
