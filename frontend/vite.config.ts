import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Frontend và API đi chung một origin nên cookie đăng nhập hoạt động, không cần CORS.
const backend = process.env.BACKEND_URL ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: Number(process.env.PORT ?? 5173), proxy: { '/api': backend, '/sanctum': backend } },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
})
