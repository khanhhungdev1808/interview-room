import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from './stores/auth'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/dang-nhap', name: 'login', component: () => import('./views/AuthView.vue') },
    { path: '/dang-ky', name: 'register', component: () => import('./views/AuthView.vue') },
    { path: '/phong/:id(\\d+)', name: 'session', component: () => import('./views/SessionView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { auth: true } },
    { path: '/tien-bo', name: 'progress', component: () => import('./views/ProgressView.vue'), meta: { auth: true } },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuth()
  await auth.check()
  if (to.meta.auth && !auth.user) return { name: 'login', query: { tiep: to.fullPath } }
})
