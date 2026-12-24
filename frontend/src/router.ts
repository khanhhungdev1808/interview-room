import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from './stores/auth'

declare module 'vue-router' {
  interface RouteMeta { title?: string; auth?: boolean; admin?: boolean }
}

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/dang-nhap', name: 'login', component: () => import('./views/AuthView.vue'), meta: { title: 'Đăng nhập' } },
    { path: '/dang-ky', name: 'register', component: () => import('./views/AuthView.vue'), meta: { title: 'Tạo tài khoản' } },
    { path: '/quen-mat-khau', name: 'forgot', component: () => import('./views/ForgotPasswordView.vue'), meta: { title: 'Quên mật khẩu' } },
    { path: '/dat-lai-mat-khau', name: 'reset', component: () => import('./views/ResetPasswordView.vue'), meta: { title: 'Đặt lại mật khẩu' } },
    { path: '/phong/:id(\\d+)', name: 'session', component: () => import('./views/SessionView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { auth: true, title: 'Buổi phỏng vấn' } },
    { path: '/hoc', name: 'learn', component: () => import('./views/LearnView.vue'), meta: { title: 'Học' } },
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
  if (to.meta.auth && !auth.user) return { name: 'login', query: { tiep: to.fullPath } }
  if (to.meta.admin && !auth.user?.is_admin) return { name: 'home' }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | Phòng phỏng vấn thử` : 'Phòng phỏng vấn thử'
})
