<script setup lang="ts">
import RichText from './RichText.vue'
import { computed, nextTick, ref } from 'vue'
import StationArt from './StationArt.vue'
import { lessonLink, levels, type LevelName } from '@/levels'
import { MAP, type Line } from '@/metro'

const props = defineProps<{ lines: Line[]; next?: string; level: LevelName; only?: Set<string> }>()
const picked = ref('')
const card = ref<HTMLElement>()

const stations = computed(() => props.lines.flatMap((l) => l.stations))
const current = computed(() => stations.value.find((s) => s.lesson.slug === (picked.value || props.next)))
const related = computed(() => stations.value.filter((s) => picked.value && current.value?.lesson.related.includes(s.lesson.slug)))

/** Tuyến chạy từ phải sang trái thì tên cũng nằm về bên trái, kẻo đè lên tên tuyến kế bên. */
const goesLeft = (l: Line) => (l.stations[1]?.x ?? Infinity) < l.stations[0]!.x
/** Tên tuyến nằm trên đoạn đi ngang đầu tiên, để không đè lên đoạn ray đi dọc. */
const signs = computed(() =>
  props.lines.map((line) => {
    const at = line.stations.find((s, i) => !s.labelAbove && line.stations[i + 1]?.y === s.y) ?? line.stations[0]!
    const left = goesLeft(line)
    return { line, x: at.x + (left ? 14 : -14), y: at.y - 26, anchor: left ? 'end' : 'start' }
  }),
)

async function pick(slug: string) {
  picked.value = slug
  await nextTick()
  card.value?.querySelector('a')?.focus({ preventScroll: true })
}
function close() {
  const slug = picked.value
  picked.value = ''
  document.getElementById(`ga-${slug}`)?.focus({ preventScroll: true })
}
/** Thẻ nằm ngay cạnh ga, không tràn ra ngoài bản đồ. Ba hàng dưới thì mở lên trên. */
const place = computed(() => {
  const s = current.value!
  const left = `clamp(0px, calc(${(s.x / MAP.width) * 100}% - 160px), calc(100% - 320px))`
  return s.y < MAP.height / 2 ? { left, top: `calc(${(s.y / MAP.height) * 100}% + 40px)` } : { left, bottom: `calc(${(1 - s.y / MAP.height) * 100}% + 40px)` }
})
</script>

<template>
  <div class="wrap" @keydown.esc="close">
  <svg :viewBox="`0 0 ${MAP.width} ${MAP.height}`" aria-label="Bản đồ kiến thức, mỗi tuyến là một nhóm, mỗi ga là một bài" role="group">
    <path v-for="l in lines" :key="l.key" class="rail" :d="l.path" :class="{ off: only && !l.stations.some((s) => only!.has(s.lesson.slug)) }" :style="{ stroke: l.color }" />

    <g v-if="current" class="walk">
      <line v-for="s in related" :key="s.lesson.slug" :x1="current.x" :y1="current.y" :x2="s.x" :y2="s.y" />
    </g>

    <text v-for="s in signs" :key="s.line.key" class="name" :x="s.x" :y="s.y" :text-anchor="s.anchor" :style="{ fill: s.line.color }">
      {{ s.line.name }}<tspan v-if="s.line.done === s.line.stations.length">, đã thông tuyến</tspan>
    </text>

    <!-- Đoàn tàu: đổi ga thì trượt tới, không nhảy cóc. -->
    <g v-if="current" class="train" :style="{ transform: `translate(${current.x}px, ${current.y}px)` }">
      <circle class="pulse" r="22" /><circle r="22" />
    </g>

    <g
      v-for="s in stations" :id="`ga-${s.lesson.slug}`" :key="s.lesson.slug" class="station" role="button" tabindex="0"
      :class="{ done: s.lesson.completed, on: s === current, near: related.includes(s), off: only && !only.has(s.lesson.slug) }"
      :aria-expanded="s.lesson.slug === picked"
      :aria-label="`${s.lesson.title}, tuyến ${s.line.name}${s.lesson.completed ? ', đã xong' : ''}${only && !only.has(s.lesson.slug) ? ', ngoài lộ trình' : ''}`"
      @click="pick(s.lesson.slug)" @keydown.enter.prevent="pick(s.lesson.slug)" @keydown.space.prevent="pick(s.lesson.slug)"
    >
      <circle class="hit" :cx="s.x" :cy="s.y" r="32" />
      <circle class="dot" :cx="s.x" :cy="s.y" r="10" />
      <text :x="s.x" :y="s.y + (s.labelAbove ? -24 : 38) + (s === current ? (s.labelAbove ? -12 : 8) : 0)" text-anchor="middle">{{ s.lesson.short }}</text>
    </g>
  </svg>
    <div v-if="picked && current" ref="card" :key="picked" class="card" role="group" :aria-label="current.lesson.title" :style="place">
      <StationArt :slug="current.lesson.slug" :line="current.line.key" live />
      <p class="on-line"><i :style="{ background: current.line.color }" />{{ current.line.name }}<template v-if="current.lesson.completed">, đã qua</template></p>
      <h2>{{ current.lesson.title }}</h2>
      <p><RichText :text="current.lesson.what" :lesson="current.lesson.slug" /></p>
      <p class="row">
        <RouterLink :to="lessonLink(current.lesson.slug, level)" class="btn go">{{ current.lesson.completed ? 'Học lại' : 'Vào ga học' }}</RouterLink>
        <RouterLink :to="{ name: 'practice', query: { mang: current.lesson.track, cap: levels[level].interview } }" class="btn">Phỏng vấn</RouterLink>
      </p>
      <button type="button" class="quiet x" aria-label="Đóng" @click="close">×</button>
    </div>
  </div>
</template>

<style scoped>
.wrap { position: relative; }
.card { position: absolute; z-index: 2; width: 320px; background: var(--bg); border: 3px solid var(--ink); border-radius: 18px; padding: 16px 18px 18px; display: grid; gap: 10px; animation: rise 0.18s ease-out; }
.card > .art { aspect-ratio: 2.1; }
.card h2 { font-size: 23px; padding-right: 28px; }
.card .btn { padding-inline: 16px; }
.on-line { display: flex; gap: 8px; align-items: center; font-weight: 500; font-size: 15px; }
.on-line i { width: 14px; height: 14px; border-radius: 5px; }
.x { position: absolute; right: 20px; top: 20px; width: 44px; min-height: 44px; padding: 0; font-size: 26px; line-height: 1; background: #fff; color: #0f211d; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
svg { display: block; width: 100%; height: auto; font: 500 16px 'Inter Variable', sans-serif; }
.rail { fill: none; stroke-width: 13; stroke-linecap: round; stroke-linejoin: round; }
.walk line { stroke: var(--ink); stroke-width: 3; stroke-dasharray: 2 9; stroke-linecap: round; }
.name { font: 750 17px 'Inter Tight Variable', sans-serif; }
.station { cursor: pointer; outline: none; }
.station text { fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 5px; stroke-linejoin: round; }
.off text { fill: var(--mut); font-size: 14px; }
.off .dot { stroke: var(--mut); stroke-width: 3; r: 7px; }
.off.done .dot { fill: var(--mut); }
.rail.off { opacity: 0.35; }
.hit { fill: transparent; }
.dot { fill: var(--bg); stroke: var(--ink); stroke-width: 4; transition: r 0.2s; }
.done .dot { fill: var(--ink); }
.station:hover .dot, .near .dot { r: 13px; }
.station:hover text, .near text, .on text { font-weight: 750; }
.station:focus-visible .hit { stroke: var(--coral); stroke-width: 3; }
.train { transition: transform 0.9s cubic-bezier(0.6, 0, 0.2, 1); }
.train circle { fill: var(--sun); stroke: var(--ink); stroke-width: 4; }
.train .pulse { stroke: var(--sun); animation: pulse 2.4s ease-out infinite; }
@keyframes pulse { from { transform: scale(1); opacity: 0.7; } to { transform: scale(1.9); opacity: 0; } }
</style>
