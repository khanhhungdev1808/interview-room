<script setup lang="ts">
const shapes = {
  work: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  role: 'M4 4h6v6H4zM14 14h6v6h-6zM14 4h6v6h-6zM10 7h4M17 10v4',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  care: 'M12 3L2 20h20zM12 10v4M12 17v.1',
  make: 'M14 6l4 4M3 21l11-11M12 4l3-2 7 7-2 3z',
  words: 'M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-5a2 2 0 0 0-2 2M20 4v14h-5a2 2 0 0 0-2 2',
  quiz: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.1M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
}
defineProps<{ name: keyof typeof shapes }>()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="shapes[name]" /></svg>
</template>

<style scoped>
svg { width: 38px; height: 38px; padding: 7px; border-radius: 12px; background: var(--sun); fill: none; stroke: var(--night); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
</style>
