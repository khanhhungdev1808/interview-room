<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuth } from './stores/auth'

const auth = useAuth()
const router = useRouter()

async function logout() {
  await auth.logout().catch(() => {})
  if (!auth.user) router.push({ name: 'home' })
}
</script>

<template>
  <header>
    <RouterLink to="/" class="brand big">Phòng phỏng vấn thử</RouterLink>
    <nav class="row">
      <template v-if="auth.user">
        <RouterLink to="/" class="btn">Luyện tập</RouterLink>
        <RouterLink to="/tien-bo" class="btn">Tiến bộ</RouterLink>
        <button type="button" @click="logout">Đăng xuất</button>
      </template>
      <template v-else>
        <RouterLink to="/dang-nhap" class="btn">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky" class="btn">Đăng ký</RouterLink>
      </template>
    </nav>
  </header>
  <main><RouterView :key="$route.path" /></main>
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; background: var(--deep); color: #fff; padding: 12px max(5vw, 16px); }
.brand { font-size: 20px; text-decoration: none; }
nav { gap: 4px; }
nav .btn, nav button { border-color: transparent; padding-inline: 12px; }
nav .router-link-exact-active { background: #ffffff22; }
</style>
