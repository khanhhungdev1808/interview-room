import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

// Chạy hệ thống thật: Laravel, queue worker và Vite, trên một database SQLite riêng cho test.
const backend = fileURLToPath(new URL('../backend', import.meta.url))
const env = {
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: `${backend}/database/e2e.sqlite`,
  INTERVIEW_DRIVER: 'offline',
  SANCTUM_STATEFUL_DOMAINS: 'localhost:5174',
}

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: 'touch database/e2e.sqlite && php artisan migrate:fresh --force && php artisan db:seed --class=DemoSeeder --force && (php artisan queue:work --sleep=1 & php artisan serve --port=8010 --no-reload)',
      cwd: backend,
      env,
      url: 'http://127.0.0.1:8010/up',
    },
    { command: 'npx vite', env: { PORT: '5174', BACKEND_URL: 'http://127.0.0.1:8010' }, url: 'http://localhost:5174' },
  ],
})
