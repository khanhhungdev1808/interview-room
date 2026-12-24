<script setup lang="ts">
import { computed } from 'vue'
import AppPicture from './AppPicture.vue'
import { art, logo } from '@/art'

/**
 * live: các vật bồng bềnh nhẹ, chỉ bật ở hình lớn.
 * mini: ô nhỏ trong danh sách, chỉ còn logo hoặc vật chính cho dễ nhận ra.
 */
const props = defineProps<{ slug: string; line: string; live?: boolean; mini?: boolean }>()
/** Nền ô hình dùng màu tươi hơn màu ray, pha với trắng mới không bị xỉn. */
const tints: Record<string, string> = { nen: '#2fc78e', ngon: '#4a90ff', fe: '#ff5fa8', be: '#ff7a5c', data: '#ffae2b', api: '#9b6bff', sys: '#1fc0d8', ops: '#5b9be6', ai: '#a9d02c' }
const it = computed(() => art[props.slug])
</script>

<template>
  <span class="art" :class="{ live, mini }" :style="{ '--c': tints[line] ?? '#4a90ff' }" aria-hidden="true">
    <template v-if="it">
      <template v-if="mini">
        <img v-if="it.logos" class="only" :src="logo(it.logos[0]!)" alt="" />
        <AppPicture v-else class="only" :name="it.things[0]" />
      </template>
      <template v-else>
        <AppPicture class="left" :name="it.things[1]" />
        <AppPicture class="right" :name="it.things[2]" />
        <AppPicture class="main" :name="it.things[0]" />
        <span v-if="it.logos" class="logos"><img v-for="l in it.logos" :key="l" :src="logo(l)" alt="" /></span>
      </template>
    </template>
  </span>
</template>

<style scoped>
.art {
  position: relative; display: block; width: 100%; aspect-ratio: 4 / 3; container-type: size; overflow: hidden; border-radius: 18px; color-scheme: light;
  background: radial-gradient(ellipse 60% 26% at 50% 88%, color-mix(in oklab, var(--c) 62%, white), transparent 72%), linear-gradient(160deg, color-mix(in oklab, var(--c) 20%, white), color-mix(in oklab, var(--c) 52%, white));
}
.art > img, .logos { position: absolute; }
/* Đặt theo tâm và chiều cao, nên khung rộng hay hẹp thì cụm hình vẫn quây lại với nhau. */
.main { width: 66cqh; left: calc(50% - 33cqh); top: 18cqh; filter: drop-shadow(0 3cqh 3cqh #0f211d40); }
.left { width: 31cqh; left: calc(50% - 58cqh); top: 13cqh; rotate: -12deg; filter: drop-shadow(0 2cqh 2cqh #0f211d33); }
.right { width: 31cqh; left: calc(50% + 27cqh); top: 7cqh; rotate: 10deg; filter: drop-shadow(0 2cqh 2cqh #0f211d33); }
.logos { left: calc(50% + 21cqh); bottom: 9cqh; display: flex; gap: 2cqh; }
.logos img { width: 30cqh; height: 30cqh; padding: 5cqh; object-fit: contain; background: #fff; border-radius: 8cqh; box-shadow: 0 2cqh 5cqh #0f211d38; }
.logos:has(img + img) { left: calc(50% + 2cqh); }
.mini { background: #fff; border: 1px solid var(--line); }
.mini .only { position: absolute; inset: 0; margin: auto; width: 84%; height: 74%; object-fit: contain; }
.live .main { animation: float 3.6s ease-in-out infinite alternate; }
.live .left { animation: float 2.9s -1s ease-in-out infinite alternate; }
.live .right { animation: float 3.2s -2s ease-in-out infinite alternate; }
@keyframes float { to { transform: translateY(-4.5cqh); } }
</style>
