<script setup lang="ts">
import AppPicture from './AppPicture.vue'

const names = { work: 'gear', role: 'puzzle-piece', code: 'laptop', care: 'warning', make: 'hammer-and-wrench', words: 'open-book', quiz: 'trophy', simple: 'light-bulb', steps: 'footprints', say: 'technologist', play: 'clapper-board', deep: 'magnifying-glass-tilted-left' }
defineProps<{ name: keyof typeof names }>()
</script>

<template><AppPicture class="icon" :name="names[name]" /></template>

<style scoped>
.icon { width: 40px; flex: none; }
</style>
