<script setup lang="ts">
import { ref } from 'vue'
import CommandPalette from './components/CommandPalette.vue'
import TermCard from './components/TermCard.vue'
import TutorPanel from './components/TutorPanel.vue'
import TabIcon from './components/TabIcon.vue'
import { focused } from './focus'
import { platform } from './platform'
import { useAuth } from './stores/auth'

const auth = useAuth()
const palette = ref<InstanceType<typeof CommandPalette>>()
</script>

<template>
  <a href="#noi-dung" class="skip" @click.prevent="($refs.main as HTMLElement).focus()">Tới nội dung chính</a>
  <header :class="{ focused }">
    <RouterLink to="/" class="brand big">Phòng phỏng vấn thử</RouterLink>
    <nav class="row" aria-label="Chính">
      <RouterLink to="/" class="btn" :class="{ here: String($route.name).match(/^(map|lesson)$/) }"><TabIcon name="map" />Bản đồ</RouterLink>
      <RouterLink to="/luyen" class="btn" :class="{ here: String($route.name).match(/^(practice|session)$/) }"><TabIcon name="talk" />Luyện tập</RouterLink>
      <RouterLink v-if="auth.user" to="/tien-bo" class="btn"><TabIcon name="chart" />Tiến bộ</RouterLink>
      <RouterLink v-if="auth.user?.is_admin" to="/quan-tri" class="btn"><TabIcon name="edit" />Câu hỏi</RouterLink>
      <template v-if="platform.accounts">
        <RouterLink v-if="auth.user" to="/tai-khoan" class="btn"><TabIcon name="user" />Tài khoản</RouterLink>
        <RouterLink v-else to="/dang-nhap" class="btn"><TabIcon name="user" />Đăng nhập</RouterLink>
      </template>
    </nav>
    <button type="button" class="find" aria-keyshortcuts="Control+K" @click="palette?.open()">Tìm <kbd>Ctrl K</kbd></button>
  </header>
  <main id="noi-dung" ref="main" tabindex="-1">
    <RouterView v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <!-- Màn hình có nhiều phần ngang hàng nên cần một thẻ bọc để chuyển cảnh. -->
        <div :key="route.path"><component :is="Component" /></div>
      </Transition>
    </RouterView>
  </main>
  <CommandPalette ref="palette" />
  <TermCard />
  <TutorPanel />
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; background: var(--deep); color: #fff; padding: 10px max(4vw, 16px); }
.brand { font-size: 20px; text-decoration: none; margin-right: auto; }
nav { gap: 2px; }
nav .btn, .find { border-color: transparent; padding-inline: 13px; font-weight: 500; }
nav .router-link-exact-active, nav .here { background: #ffffff24; font-weight: 600; }
.find { border-color: #ffffff59; }
kbd { font: 500 13px 'Inter Variable', sans-serif; margin-left: 8px; opacity: 0.85; }
main:focus { outline: none; }
.skip { position: absolute; left: -999px; background: var(--sun); color: var(--night); padding: 10px 16px; z-index: 1; }
.skip:focus { left: 8px; top: 8px; }
/* Trên điện thoại, menu xuống đáy màn hình để bấm được bằng ngón cái. */
@media (max-width: 640px) {
  nav { position: fixed; z-index: 5; inset: auto 0 0; height: var(--tab); background: var(--deep); display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; padding: 4px 8px; }
  nav .btn { flex-direction: column; gap: 1px; padding: 4px 2px; border-radius: 14px; font-size: 13px; line-height: 1.2; }
  .focused nav { display: none; }
  main { padding-bottom: var(--tab); }
  .focused + main { padding-bottom: 0; }
  kbd { display: none; }
}
</style>
<style>
.page-enter-active, .page-leave-active { transition: opacity 0.16s, transform 0.16s; }
.page-enter-from { opacity: 0; transform: translateY(8px); }
.page-leave-to { opacity: 0; }
</style>
