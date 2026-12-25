<script setup lang="ts">
import { computed } from 'vue'
import type { Net } from '@/visuals/types'

const props = defineProps<{ net: Net }>()
const R = 23
/** Đường nối dừng ở mép vòng tròn. Mũi tên quay ngược thì uốn cong lên cho khỏi đè mũi tên xuôi. */
const lines = computed(() => {
  const at = new Map(props.net.nodes.map((n) => [n.id, n]))
  return props.net.links.flatMap((l) => {
    const [a, b] = [at.get(l.from), at.get(l.to)]
    if (!a || !b) return []
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d]
    const gap = l.arrow ? R + 9 : R
    return [{ ...l, key: `${l.from}-${l.to}`, d: `M${a.x + ux * R} ${a.y + uy * R} L${b.x - ux * gap} ${b.y - uy * gap}` }]
  })
})
</script>

<template>
  <div class="scroll" tabindex="0" role="region" aria-label="Hình minh hoạ">
    <svg :viewBox="`0 0 ${net.width} ${net.height}`" :style="{ maxWidth: `${net.width}px`, minWidth: `${Math.min(net.width, 420) * 0.78}px` }" role="img" :aria-label="`Hình gồm ${net.nodes.map((n) => `${n.label}${n.note ? ` (${n.note})` : ''}`).join(', ')}`">
      <defs>
        <marker id="mui-ten" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke" /></marker>
      </defs>
      <path v-for="l in lines" :key="l.key" class="link" :class="l.tone" :d="l.d" :marker-end="l.arrow ? 'url(#mui-ten)' : undefined" />
      <g v-for="n in net.nodes" :key="n.id" class="node" :class="n.tone">
        <circle :cx="n.x" :cy="n.y" :r="R" />
        <text :x="n.x" :y="n.y + 6" text-anchor="middle">{{ n.label }}</text>
        <text v-if="n.note" class="note" :x="n.x" :y="n.y + R + 20" text-anchor="middle">{{ n.note }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.scroll { overflow-x: auto; }
svg { display: block; width: 100%; height: auto; margin-inline: auto; font: 600 16px 'Inter Variable', sans-serif; }
.link { stroke: light-dark(#7c918b, #6f8a83); stroke-width: 3; fill: none; }
.link.good { stroke: var(--fill); stroke-width: 5; }
circle { fill: var(--bg); stroke: light-dark(#7c918b, #6f8a83); stroke-width: 3; transition: fill 0.25s; }
text { fill: var(--ink); }
.note { font-size: 14px; }
.look circle { fill: var(--sun); stroke: var(--night); }
.look text:not(.note) { fill: var(--night); }
.good circle { fill: var(--fill); stroke: var(--fill); }
.good text:not(.note) { fill: light-dark(#fff, #06231f); }
.mark circle { fill: var(--warn-bg); stroke: light-dark(#8a6a00, #ffd23f); }
.off circle { fill: none; stroke-dasharray: 5 5; }
.off text:not(.note) { fill: var(--mut); font-weight: 500; }
</style>
