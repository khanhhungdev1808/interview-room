<script setup lang="ts">
import { score } from '@/format'

defineProps<{ stops: { label: string; score: number | null }[]; at: number }>()
</script>

<template>
  <ol :style="{ '--n': stops.length }">
    <li v-for="(s, i) in stops" :key="i" :class="{ done: s.score !== null, now: i === at }" :aria-current="i === at ? 'step' : undefined">
      <i /><span>{{ s.label }}<b v-if="s.score !== null">, {{ score(s.score) }}</b></span>
    </li>
  </ol>
</template>

<style scoped>
ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
li { margin: 0; position: relative; padding: 36px 10px 0 0; font-weight: 500; line-height: 1.25; }
li::before { content: ''; position: absolute; left: 0; right: 0; top: 10px; height: 8px; background: var(--track, #ffffff59); }
li.done::before { background: var(--stop, var(--sun)); }
li:last-child::before { right: auto; width: 14px; }
i { position: absolute; left: 0; top: 0; width: 28px; height: 28px; border-radius: 50%; border: 5px solid var(--stop, #fff); background: var(--stop-bg, var(--night)); }
.done i { background: var(--stop, var(--sun)); border-color: var(--stop, var(--sun)); }
.now i { background: var(--stop, var(--sun)); border-color: #fff; }
.now { font-weight: 700; }
@media (max-width: 860px) { li { padding-bottom: 0; min-height: 28px; } li span { display: none; } }
</style>
