<script setup lang="ts">
import { scenes } from '@/scenes'

defineProps<{ line: string }>()
</script>

<template>
  <div class="scene" aria-hidden="true">
    <!-- eslint-disable-next-line vue/no-v-html -- hình vẽ sẵn trong mã nguồn, không phải dữ liệu người dùng -->
    <svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice" v-html="scenes[line] ?? ''" />
    <!-- Tàu vào ga một lần rồi đứng yên, không chạy mãi gây rối mắt khi đọc. -->
    <svg class="train" viewBox="0 0 250 50">
      <path d="M4 14a8 8 0 0 1 8-8h64v34H4zM82 6h72v34H82zM160 6h52c20 0 34 16 36 34h-88z" fill="#ffd23f" />
      <path d="M12 14h16v12H12zM34 14h16v12H34zM56 14h14v12H56zM90 14h16v12H90zM112 14h16v12h-16zM134 14h14v12h-14zM168 14h16v12h-16zM192 14h16c8 1 14 6 18 12h-34z" fill="#0f211d" />
      <path d="M4 32h244v4H4z" fill="#e5533d" />
      <path d="M22 44a5 5 0 1 0 .1 0M58 44a5 5 0 1 0 .1 0M100 44a5 5 0 1 0 .1 0M136 44a5 5 0 1 0 .1 0M178 44a5 5 0 1 0 .1 0M222 44a5 5 0 1 0 .1 0" transform="translate(0 -5)" fill="#0f211d" />
    </svg>
  </div>
</template>

<style scoped>
.scene { position: relative; height: clamp(84px, 11vw, 140px); background: var(--deep); overflow: hidden; border-bottom: 8px solid #0f211d; }
svg:first-child { display: block; width: 100%; height: 100%; }
.train { position: absolute; bottom: -3px; right: 6%; width: clamp(150px, 20vw, 250px); animation: arrive 3.2s cubic-bezier(0.1, 0.6, 0.2, 1); }
@keyframes arrive { from { transform: translateX(-100vw); } }
svg :deep(.a) { fill: #0c5647; }
svg :deep(.b) { fill: #15705e; }
svg :deep(.c) { fill: #2a917b; }
svg :deep(.y) { fill: #ffd98f; }
svg :deep(:is(.line-b, .line-c)) { fill: none; stroke: #15705e; stroke-width: 4; stroke-linecap: round; }
svg :deep(.line-c) { stroke: #2a917b; }
svg :deep(.wide) { stroke-width: 9; }
</style>
