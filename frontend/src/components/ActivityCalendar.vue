<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ days: { date: string; count: number }[] }>()
const total = computed(() => props.days.reduce((sum, d) => sum + d.count, 0))
const active = computed(() => props.days.filter((d) => d.count).length)
const label = (date: string) => date.split('-').reverse().map(Number).join('/')
</script>

<template>
  <figure>
    <div class="grid" role="img" :aria-label="`${total} buổi trong ${active} ngày, 16 tuần gần nhất`">
      <i v-for="d in days" :key="d.date" :class="`c${Math.min(d.count, 3)}`" :title="`${label(d.date)}: ${d.count} buổi`" />
    </div>
    <figcaption class="mut">{{ total }} buổi trong {{ active }} ngày, 16 tuần gần nhất. Mỗi cột là một tuần, bắt đầu từ thứ hai.</figcaption>
  </figure>
</template>

<style scoped>
figure { margin: 0; }
.grid { display: grid; grid-template-rows: repeat(7, auto); grid-auto-flow: column; grid-auto-columns: minmax(0, 24px); gap: 4px; margin-bottom: 12px; }
i { aspect-ratio: 1; border-radius: 4px; background: light-dark(#e3eae7, #1d332d); }
.c1 { background: light-dark(#8fc2ae, #2f6a58); }
.c2 { background: light-dark(#3a8a72, #57a48b); }
.c3 { background: light-dark(#00463c, #b5e6cf); }
</style>
