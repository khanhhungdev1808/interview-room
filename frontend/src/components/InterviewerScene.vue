<script setup lang="ts">
import AppPicture from './AppPicture.vue'

export type Mood = 'ask' | 'listen' | 'think' | 'happy'
defineProps<{ mood: Mood }>()
</script>

<template>
  <div class="office" aria-hidden="true" :class="mood">
    <span class="view"><AppPicture name="cityscape-at-dusk" /></span>
    <AppPicture class="plant" name="potted-plant" />
    <AppPicture class="person" name="office-worker" />
    <AppPicture v-if="mood === 'think'" class="sign" name="thought-balloon" />
    <AppPicture v-if="mood === 'happy'" class="sign" name="party-popper" />
    <i class="table" />
    <AppPicture v-if="mood === 'happy'" class="note" name="thumbs-up" />
    <AppPicture v-else class="note" name="memo" />
    <AppPicture class="laptop" name="laptop" />
    <AppPicture class="cup" name="hot-beverage" />
  </div>
</template>

<style scoped>
.office { position: relative; height: 100%; aspect-ratio: 2; max-width: 100%; container-type: size; overflow: hidden; }
.office > * { position: absolute; }
.view { right: 6cqh; top: 9cqh; width: 72cqh; height: 56cqh; overflow: hidden; border: 2.4cqh solid #2c1f3c; border-radius: 4cqh; background: #5a3f7e; }
.view img { width: 116%; margin: -20% 0 0 -8%; }
.plant { width: 40cqh; right: 2cqh; bottom: 14cqh; }
.person { width: 78cqh; right: 52cqh; bottom: 9cqh; transform-origin: 50% 90%; filter: drop-shadow(0 2cqh 3cqh #0f211d55); }
.sign { width: 27cqh; right: 40cqh; top: 6cqh; animation: pop 0.3s ease-out; }
.table { left: 0; right: 0; bottom: 0; height: 11.6cqh; background: linear-gradient(#b5694f 22%, #8c4f3f 0); }
.laptop { width: 36cqh; right: 92cqh; bottom: 3cqh; filter: drop-shadow(0 1cqh 1cqh #0f211d55); }
.note { width: 22cqh; right: 66cqh; bottom: 2cqh; }
.cup { width: 20cqh; right: 38cqh; bottom: 4cqh; }
.listen .person { animation: nod 1.9s ease-in-out infinite; }
.think .person { transform: rotate(-3deg); }
.think .note { animation: write 0.7s ease-in-out infinite alternate; }
.happy .person { animation: nod 1s ease-in-out 3; }
@keyframes nod { 0%, 55%, 100% { transform: translateY(0); } 75% { transform: translateY(2.4cqh) scaleY(0.985); } }
@keyframes write { to { transform: translateX(-3cqh) rotate(-6deg); } }
@keyframes pop { from { transform: scale(0.4); opacity: 0; } }
</style>
