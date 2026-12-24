<script setup lang="ts">
import { computed } from 'vue'
import { MAP, type Line } from '@/metro'

const props = defineProps<{ lines: Line[]; selected?: string }>()
const emit = defineEmits<{ select: [slug: string]; open: [slug: string] }>()

const stations = computed(() => props.lines.flatMap((l) => l.stations))
const current = computed(() => stations.value.find((s) => s.lesson.slug === props.selected))
const related = computed(() => stations.value.filter((s) => current.value?.lesson.related.includes(s.lesson.slug)))

function pick(slug: string) {
  if (slug === props.selected) emit('open', slug)
  else emit('select', slug)
}
</script>

<template>
  <svg :viewBox="`0 0 ${MAP.width} ${MAP.height}`" aria-label="Bản đồ kiến thức, mỗi tuyến là một nhóm, mỗi ga là một bài" role="group">
    <path v-for="l in lines" :key="l.key" class="rail" :d="l.path" :style="{ stroke: l.color }" />

    <g v-if="current" class="walk">
      <line v-for="s in related" :key="s.lesson.slug" :x1="current.x" :y1="current.y" :x2="s.x" :y2="s.y" />
    </g>

    <text v-for="l in lines" :key="l.key" class="name" :x="l.stations[0]!.x - 14" :y="l.stations[0]!.y - 26" :style="{ fill: l.color }">
      {{ l.name }}<tspan v-if="l.done === l.stations.length">, đã thông tuyến</tspan>
    </text>

    <!-- Đoàn tàu: đổi ga thì trượt tới, không nhảy cóc. -->
    <g v-if="current" class="train" :style="{ transform: `translate(${current.x}px, ${current.y}px)` }">
      <circle class="pulse" r="22" /><circle r="22" />
    </g>

    <g
      v-for="s in stations" :key="s.lesson.slug" class="station" role="button" tabindex="0"
      :class="{ done: s.lesson.completed, on: s === current, near: related.includes(s) }"
      :aria-pressed="s === current"
      :aria-label="`${s.lesson.title}, tuyến ${s.line.name}${s.lesson.completed ? ', đã xong' : ''}`"
      @click="pick(s.lesson.slug)" @keydown.enter.prevent="pick(s.lesson.slug)" @keydown.space.prevent="pick(s.lesson.slug)"
    >
      <circle class="hit" :cx="s.x" :cy="s.y" r="32" />
      <circle class="dot" :cx="s.x" :cy="s.y" r="10" />
      <text :x="s.x" :y="s.y + (s.labelAbove ? -24 : 38) + (s === current ? (s.labelAbove ? -12 : 8) : 0)" text-anchor="middle">{{ s.lesson.short }}</text>
    </g>
  </svg>
</template>

<style scoped>
svg { display: block; width: 100%; height: auto; font: 500 16px 'Inter Variable', sans-serif; }
.rail { fill: none; stroke-width: 13; stroke-linecap: round; stroke-linejoin: round; }
.walk line { stroke: var(--ink); stroke-width: 3; stroke-dasharray: 2 9; stroke-linecap: round; }
.name { font: 750 17px 'Inter Tight Variable', sans-serif; }
.station { cursor: pointer; outline: none; }
.station text { fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 5px; stroke-linejoin: round; }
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
