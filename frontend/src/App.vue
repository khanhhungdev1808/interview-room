<script setup lang="ts">
import { useAuth } from './stores/auth'

const auth = useAuth()
</script>

<template>
  <a href="#noi-dung" class="skip">Tới nội dung chính</a>
  <header>
    <RouterLink to="/" class="brand big">Phòng phỏng vấn thử</RouterLink>
    <nav class="row" aria-label="Chính">
      <template v-if="auth.user">
        <RouterLink to="/" class="btn">Luyện tập</RouterLink>
        <RouterLink to="/hoc" class="btn" active-class="router-link-exact-active">Học</RouterLink>
        <RouterLink to="/tien-bo" class="btn">Tiến bộ</RouterLink>
        <RouterLink v-if="auth.user.is_admin" to="/quan-tri" class="btn">Câu hỏi</RouterLink>
        <RouterLink to="/tai-khoan" class="btn">Tài khoản</RouterLink>
      </template>
      <template v-else>
        <RouterLink to="/hoc" class="btn" active-class="router-link-exact-active">Học</RouterLink>
        <RouterLink to="/dang-nhap" class="btn">Đăng nhập</RouterLink>
        <RouterLink to="/dang-ky" class="btn">Đăng ký</RouterLink>
      </template>
    </nav>
  </header>
  <main id="noi-dung" tabindex="-1"><RouterView :key="$route.path" /></main>
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; background: var(--deep); color: #fff; padding: 12px max(5vw, 16px); }
.brand { font-size: 20px; text-decoration: none; }
nav { gap: 4px; }
nav .btn { border-color: transparent; padding-inline: 12px; }
nav .router-link-exact-active { background: #ffffff22; }
main:focus { outline: none; }
.skip { position: absolute; left: -999px; background: var(--coral); color: #24100b; padding: 10px 16px; z-index: 1; }
.skip:focus { left: 8px; top: 8px; }
@media (max-width: 480px) { header { padding-block: 10px; } nav .btn { padding-inline: 9px; font-size: 15px; } nav { margin-inline: -9px; } }
</style>
