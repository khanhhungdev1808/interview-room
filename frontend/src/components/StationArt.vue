<script setup lang="ts">
import { art } from '@/art'
import { lineColor } from '@/metro'

/** live: cho hình chuyển động nhẹ. Chỉ bật ở hình lớn, danh sách dài thì để yên cho đỡ rối mắt. */
defineProps<{ slug: string; line: string; live?: boolean }>()
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- hình vẽ sẵn trong mã nguồn, không phải dữ liệu người dùng -->
  <svg viewBox="0 0 160 120" aria-hidden="true" :class="{ live }" :style="{ background: lineColor(line) }" v-html="art[slug] ?? ''" />
</template>

<style scoped>
svg { display: block; width: 100%; aspect-ratio: 4 / 3; border-radius: 14px; color-scheme: light; }
svg :deep(.w) { fill: #fff; }
svg :deep(.k) { fill: #0f211d; }
svg :deep(.y) { fill: #ffd23f; }
svg :deep(.g) { fill: #a9ecc9; }
svg :deep(.s) { fill: #0f211d38; }
svg :deep(.l) { fill: #ffffff59; }
svg :deep(.none) { fill: none; stroke: none; }
svg :deep(.glass) { fill: #ffffff80; stroke: #0f211d; stroke-width: 6; }
svg :deep(:is(.ow, .ok, .oy, .og, .thin)) { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
svg :deep(.ow) { stroke: #fff; }
svg :deep(.ok) { stroke: #0f211d; }
svg :deep(.oy) { stroke: #ffd23f; }
svg :deep(.og) { stroke: #a9ecc9; }
svg :deep(.thin) { stroke: #0f211d; stroke-width: 2.4; }
svg :deep(.thin-w) { stroke-width: 2.4; }
svg :deep(.fat) { stroke-width: 7; }
svg :deep(.dash) { stroke-dasharray: 1 8; }
svg :deep(.dash-w) { stroke: #fff; stroke-width: 3; stroke-dasharray: 7 7; }
.live :deep(g:is(.bob, .spin, .blink, .slide, .pulse)) { transform-box: fill-box; transform-origin: center; }
.live :deep(.bob) { animation: bob 2.6s ease-in-out infinite alternate; }
.live :deep(.spin) { animation: spin 9s linear infinite; }
.live :deep(.blink) { animation: blink 2.8s ease-in-out infinite; }
.live :deep(.slide) { animation: slide 3s ease-in-out infinite alternate; }
.live :deep(.pulse) { animation: beat 1.8s ease-in-out infinite; }
@keyframes bob { to { transform: translateY(-6px); } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes blink { 0%, 80%, 100% { opacity: 1; } 90% { opacity: 0.25; } }
@keyframes slide { to { transform: translateX(8px); } }
@keyframes beat { 50% { transform: scale(1.12); } }
</style>
