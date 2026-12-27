import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

// Bản chạy trong artifact của Claude: cùng giao diện, chỉ thay ba file nói chuyện với bên ngoài.
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    vue(),
    {
      // Chỉ giữ chữ Latin và tiếng Việt, rồi nhúng thẳng font vào CSS.
      name: 'artifact-fonts',
      enforce: 'pre',
      transform: (code, id) => (/fontsource.*\.css/.test(id) ? code.replace(/@font-face\s*{[^}]*(cyrillic|greek|latin-ext)[^}]*}/g, '') : undefined),
    },
    {
      name: 'artifact-html',
      transformIndexHtml: { order: 'post', handler: (html) =>
        html.replace(/\s*<link rel="icon"[^>]*>/, '').replace(
          /<meta name="description"[^>]*>/,
          '<meta name="claude:search" content="DevMetro: web học và luyện phỏng vấn cho lập trình viên bằng tiếng Việt. Trang đầu là bản đồ metro gồm 72 ga kiến thức về giải thuật, Git, ngôn ngữ, framework, database, Kafka, Docker, AI, mỗi ga có ba mức Cơ bản, Junior, Middle và câu kiểm tra riêng. Có lộ trình theo nghề Backend, Frontend, Full-stack. Bài giải thuật có hình chạy từng bước và ô viết code chấm bằng test, bài Git có chỗ gõ lệnh và xem lịch sử commit đổi theo. Phần luyện tập cho ngồi trước một người phỏng vấn vẽ tay, trả lời rồi được AI chấm và nhận xét từng dòng như code review. Có lịch ôn, lịch sử điểm và chủ đề yếu.">',
        )
          // Trang nằm trong khung cách ly, script thường tải chắc chắn hơn module.
          .replace(/<script type="module" crossorigin/, '<script defer')
          .replace(/<link rel="stylesheet" crossorigin/, '<link rel="stylesheet"'),
      },
    },
  ],
  resolve: {
    alias: [
      { find: '@/api', replacement: src('artifact/api.ts') },
      { find: /^\.\/api$/, replacement: src('artifact/api.ts') },
      { find: '@/composables/useSpeech', replacement: src('artifact/useSpeech.ts') },
      { find: '@/platform', replacement: src('artifact/platform.ts') },
      { find: /^\.\/platform$/, replacement: src('artifact/platform.ts') },
      { find: '@', replacement: src('') },
    ],
  },
  build: {
    outDir: 'dist-artifact',
    chunkSizeWarningLimit: 1700,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: 'app[extname]' } },
  },
})
