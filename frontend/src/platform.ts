import { createWebHistory, type RouterHistory } from 'vue-router'

/** Những gì khác nhau giữa bản có máy chủ và bản chạy trong artifact (src/artifact/platform.ts). */
export const platform = {
  accounts: true,
  sharing: true,
  history: (): RouterHistory => createWebHistory(),
}
