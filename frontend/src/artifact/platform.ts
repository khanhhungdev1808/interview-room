import { createMemoryHistory } from 'vue-router'

const KEY = 'route'

/** Artifact không cho đổi đường dẫn, nên giữ trang đang xem trong sessionStorage để tải lại không bị đưa về đầu. */
function history() {
  const memory = createMemoryHistory()
  const remember = (to: string) => {
    try {
      sessionStorage.setItem(KEY, to)
    } catch {
      /* Không nhớ được thì tải lại sẽ về bản đồ. */
    }
  }
  try {
    memory.replace(sessionStorage.getItem(KEY) ?? '/')
  } catch {
    /* Như trên. */
  }
  const { push, replace } = memory
  memory.push = (to, data) => (remember(to), push(to, data))
  memory.replace = (to, data) => (remember(to), replace(to, data))
  return memory
}

export const platform = { accounts: false, sharing: false, history }
