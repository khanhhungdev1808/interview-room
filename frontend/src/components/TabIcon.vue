<script setup lang="ts">
const shapes = {
  map: 'M4 7h8l6 10h2M4 17h5',
  talk: 'M4 5h16v11h-9l-5 4v-4H4z',
  chart: 'M5 20v-7M12 20V5M19 20v-10',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  edit: 'M4 20h4L20 8l-4-4L4 16z',
}
defineProps<{ name: keyof typeof shapes }>()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="shapes[name]" /></svg>
</template>

<style scoped>
svg { display: none; width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 640px) { svg { display: block; } }
</style>
