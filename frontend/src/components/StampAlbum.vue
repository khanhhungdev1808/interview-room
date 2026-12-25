<script setup lang="ts">
import { computed, ref } from 'vue'
import StationStamp from './StationStamp.vue'
import { buildLines } from '@/metro'
import type { LessonGroup } from '@/types'

const props = defineProps<{ groups: LessonGroup[] }>()
const all = ref(false)
const lines = computed(() => buildLines(props.groups))
const total = computed(() => lines.value.reduce((n, l) => n + l.stations.length, 0))
const done = computed(() => lines.value.reduce((n, l) => n + l.done, 0))
/** Tuyến nào đã có tem thì hiện trước. Chưa có con nào thì mời bắt đầu từ tuyến đầu. */
const started = computed(() => (done.value ? lines.value.filter((l) => l.done) : lines.value.slice(0, 1)))
</script>

<template>
  <div class="stack">
    <div>
      <h2>Sổ tem của bạn: {{ done }} trên {{ total }}</h2>
      <p class="mut">Làm đúng hết câu kiểm tra của một ga là được đóng tem. Gom đủ tem một tuyến là thông tuyến.</p>
    </div>
    <section v-for="l in all ? lines : started" :key="l.key">
      <h3>{{ l.name }}, {{ l.done === l.stations.length ? 'đã thông tuyến' : `${l.done}/${l.stations.length}` }}</h3>
      <ul>
        <li v-for="s in l.stations" :key="s.lesson.slug">
          <RouterLink :to="`/hoc/${s.lesson.slug}`" :aria-label="`${s.lesson.title}${s.lesson.completed ? ', đã có tem' : ', chưa có tem'}`">
            <StationStamp :slug="s.lesson.slug" :line="l.key" :name="s.lesson.short" :done="s.lesson.completed" />
          </RouterLink>
        </li>
      </ul>
    </section>
    <p v-if="started.length < lines.length"><button type="button" @click="all = !all">{{ all ? 'Chỉ xem tuyến đã đi' : `Xem cả ${lines.length} tuyến` }}</button></p>
  </div>
</template>

<style scoped>
h2 + p { margin-top: 8px; }
section { margin-top: 8px; }
ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 16px; }
@media (max-width: 480px) { ul { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; } }
li { margin: 0; }
a { display: block; text-decoration: none; transition: transform 0.15s; }
a:hover { transform: translateY(-3px) rotate(-1deg); }
</style>
