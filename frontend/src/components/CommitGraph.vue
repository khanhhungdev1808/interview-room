<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { layout } from '@/git/graph'

const props = defineProps<{ graph: ReturnType<typeof layout> }>()
const at = computed(() => new Map(props.graph.spots.map((s) => [s.commit.id, s])))
const links = computed(() =>
  props.graph.spots.flatMap((s) =>
    s.commit.parents.flatMap((p) => {
      const from = at.value.get(p)
      if (!from) return []
      const [a, b] = [from.x + 18, s.x - 18]
      // Tách nhánh thì rẽ ngay từ đầu, nhập nhánh thì đi thẳng tới gần cuối mới rẽ, để không cắt qua chữ của commit khác.
      const turn = Math.min(82, b - a)
      const curve = (x: number) => `C${x + turn / 2} ${from.y} ${x + turn / 2} ${s.y} ${x + turn} ${s.y}`
      const d = from.y === s.y ? `M${a} ${from.y} H${b}` : s.y > from.y ? `M${a} ${from.y} ${curve(a)} H${b}` : `M${a} ${from.y} H${b - turn} ${curve(b - turn)}`
      return [{ key: `${p}-${s.commit.id}`, lost: s.lost, d }]
    }),
  ),
)
const short = (text: string) => (text.length > 15 ? `${text.slice(0, 14)}…` : text)
const wide = (text: string) => text.length * 8.4 + 18
/** Có commit mới thì cuộn tới cuối cho thấy nó. */
const box = ref<HTMLElement>()
watch(() => props.graph.spots.length, () => nextTick(() => box.value?.scrollTo({ left: box.value.scrollWidth })), { immediate: true })
</script>

<template>
  <div ref="box" class="scroll" tabindex="0" role="region" aria-label="Hình lịch sử commit">
    <p v-if="!graph.spots.length" class="mut">Chưa có commit nào.</p>
    <svg v-else :width="graph.width" :height="graph.height" :viewBox="`0 0 ${graph.width} ${graph.height}`" role="img" :aria-label="graph.spots.map((s) => `${s.commit.id} ${s.commit.message}${s.labels.length ? `, ${s.labels.map((l) => l.text).join(', ')}` : ''}${s.lost ? ', không còn nhánh nào giữ' : ''}`).join('. ')">
      <path v-for="l in links" :key="l.key" class="link" :class="{ lost: l.lost }" :d="l.d" />
      <g v-for="s in graph.spots" :key="s.commit.id" :class="{ lost: s.lost, head: s.labels.some((l) => l.kind === 'head') }">
        <circle :cx="s.x" :cy="s.y" r="18" />
        <text class="message" :x="s.x" :y="s.y + 36" text-anchor="middle">{{ short(s.commit.message) }}</text>
        <text class="id" :x="s.x" :y="s.y + 52" text-anchor="middle">{{ s.commit.id }}</text>
        <g v-for="(l, i) in s.labels" :key="l.text" class="tag" :class="l.kind">
          <rect :x="s.x - wide(l.text) / 2" :y="s.y - 46 - i * 26" :width="wide(l.text)" height="23" rx="8" />
          <text :x="s.x" :y="s.y - 30 - i * 26" text-anchor="middle">{{ l.text }}</text>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.scroll { overflow-x: auto; background: var(--soft); border-radius: 18px; padding: 10px 12px; min-height: 150px; display: grid; align-content: center; }
svg { display: block; font: 500 13px 'Inter Variable', sans-serif; overflow: visible; }
.link { stroke: light-dark(#7c918b, #6f8a83); stroke-width: 4; fill: none; }
circle { fill: var(--bg); stroke: var(--fill); stroke-width: 5; }
.head circle { fill: var(--sun); }
text { fill: var(--ink); }
.message, .id { paint-order: stroke; stroke: var(--soft); stroke-width: 6px; stroke-linejoin: round; }
.id { font: 12px ui-monospace, SFMono-Regular, Consolas, monospace; fill: var(--mut); }
.lost circle { stroke: light-dark(#7c918b, #6f8a83); stroke-dasharray: 5 5; }
.link.lost { stroke-dasharray: 5 6; opacity: 0.7; }
.lost .message { fill: var(--mut); }
.tag text { font-weight: 650; }
.tag rect { fill: var(--tint); stroke: var(--fill); stroke-width: 1.5; }
.tag.head rect { fill: var(--fill); }
.tag.head text { fill: light-dark(#fff, #06231f); }
.tag.remote rect { fill: var(--bg); stroke-dasharray: 4 3; }
</style>
