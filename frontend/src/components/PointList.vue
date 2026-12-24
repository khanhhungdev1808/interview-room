<script setup lang="ts">
defineProps<{ title: string; items?: string[] }>()
</script>

<template>
  <div v-if="items?.length">
    <h3>{{ title }}</h3>
    <ul><li v-for="(item, i) in items" :key="i">{{ item }}</li></ul>
  </div>
</template>
