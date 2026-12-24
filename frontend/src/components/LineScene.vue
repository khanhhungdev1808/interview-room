<script setup lang="ts">
import { computed } from 'vue'
import AppPicture from './AppPicture.vue'
import { scenes } from '@/scenes'

const props = defineProps<{ line: string }>()
const scene = computed(() => scenes[props.line])
/** Vật cao đến đâu cũng chừa một khoảng trời phía trên, không bị cắt mất ngọn. */
const place = (x: number, size: number, up = 0) => ({ left: `${x}%`, width: `${size * 0.84}cqh`, bottom: `${Math.min(19 + up, 96 - size * 0.84)}cqh` })
</script>

<template>
  <div v-if="scene" class="scene" aria-hidden="true" :style="{ background: scene.sky }">
    <i class="ground" :style="{ background: scene.ground }" />
    <AppPicture v-for="([name, x, size, up], i) in scene.things" :key="i" class="thing" :name="name" :style="place(x, size, up)" />
    <!-- Tàu vào ga một lần rồi đứng yên, không chạy mãi gây rối mắt khi đọc. -->
    <span class="train"><AppPicture v-for="n in 3" :key="n" name="railway-car" /></span>
  </div>
</template>

<style scoped>
.scene { position: relative; height: clamp(110px, 14vw, 180px); container-type: size; overflow: hidden; }
.ground { position: absolute; inset: 76% 0 0; }
.ground::after { content: ''; position: absolute; inset: 62% 0 0; background: #2d3440; border-top: 3px solid #aeb6c0; }
.thing { position: absolute; }
.train { position: absolute; bottom: 5cqh; right: 5%; display: flex; animation: arrive 3.2s cubic-bezier(0.1, 0.6, 0.2, 1); filter: drop-shadow(0 3px 4px #0f211d4d); }
.train img { width: 48cqh; margin-right: -3cqh; }
@keyframes arrive { from { transform: translateX(-100vw); } }
@media (max-width: 640px) { .thing:nth-of-type(3n) { display: none; } }
</style>
