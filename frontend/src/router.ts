import { createRouter } from 'vue-router'
import { help } from './help'
import { platform } from './platform'
import { useAuth } from './stores/auth'

declare module 'vue-router' {
  interface RouteMeta { title?: string; auth?: boolean; admin?: boolean }
}

export const router = createRouter({
  history: platform.history(),
  scrollBehavior: async (_to, _from, saved) => {
    if (!saved) return { top: 0 }
    // Bấm Quay lại: chờ trang đủ dài rồi mới về đúng chỗ đang xem.
    for (let i = 0; i < 20 && document.documentElement.scrollHeight < saved.top + innerHeight; i++) await new Promise((r) => setTimeout(r, 50))
    return saved
  },
  routes: [
    { path: '/', name: 'map', component: () => import('./views/MapView.vue') },
    { path: '/luyen', name: 'practice', component: () => import('./views/PracticeView.vue'), meta: { title: 'Luyện phỏng vấn' } },
    { path: '/dang-nhap', name: 'login', component: () => import('./views/AuthView.vue'), meta: { title: 'Đăng nhập' } },
    { path: '/dang-ky', name: 'register', component: () => import('./views/AuthView.vue'), meta: { title: 'Tạo tài khoản' } },
    { path: '/quen-mat-khau', name: 'forgot', component: () => import('./views/ForgotPasswordView.vue'), meta: { title: 'Quên mật khẩu' } },
    { path: '/dat-lai-mat-khau', name: 'reset', component: () => import('./views/ResetPasswordView.vue'), meta: { title: 'Đặt lại mật khẩu' } },
    { path: '/phong/:id(\\d+)', name: 'session', component: () => import('./views/SessionView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { auth: true, title: 'Buổi phỏng vấn' } },
    { path: '/hoc', redirect: '/' },
    { path: '/hoc/:slug', name: 'lesson', component: () => import('./views/LessonView.vue'), props: true, meta: { title: 'Bài học' } },
    { path: '/tien-bo', name: 'progress', component: () => import('./views/ProgressView.vue'), meta: { auth: true, title: 'Tiến bộ' } },
    { path: '/tai-khoan', name: 'account', component: () => import('./views/AccountView.vue'), meta: { auth: true, title: 'Tài khoản' } },
    { path: '/quan-tri', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { auth: true, admin: true, title: 'Ngân hàng câu hỏi' } },
    { path: '/xem/:token', name: 'shared', component: () => import('./views/SharedView.vue'), props: true, meta: { title: 'Kết quả được chia sẻ' } },
    { path: '/:rest(.*)*', name: 'missing', component: () => import('./views/NotFoundView.vue'), meta: { title: 'Không tìm thấy trang' } },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuth()
  await auth.check()
  // Mất kết nối thì cứ mở trang, trang đó tự báo lỗi và có nút thử lại.
  if (auth.unsure) return
  if (to.meta.auth && !auth.user) return { name: 'login', query: { tiep: to.fullPath } }
  if (to.meta.admin && !auth.user?.is_admin) return { name: 'map' }
})

/**
 * Web vừa được cập nhật thì trang đang mở từ trước đòi những file không còn nữa, bấm menu sẽ không có gì xảy ra.
 * Tải lại hẳn trang đó để lấy bản mới. Vừa tải lại mà vẫn hỏng thì thôi, kẻo lặp mãi.
 */
router.onError((error, to) => {
  if (!/dynamically imported module|module script failed|preload CSS/i.test(String(error))) return
  try {
    if (Date.now() - Number(sessionStorage.getItem('reloaded')) < 10_000) return
    sessionStorage.setItem('reloaded', String(Date.now()))
  } catch {
    return
  }
  location.assign(router.resolve(to).href)
})

router.afterEach((to, from) => {
  if (to.name !== 'lesson') {
    help.from = null
    if (to.name !== 'session') help.at = null
  }
  else if (from.name === 'session') help.from = from.fullPath
  document.title = to.meta.title ? `${to.meta.title} | DevMetro` : 'DevMetro | Học và luyện phỏng vấn lập trình'
})
