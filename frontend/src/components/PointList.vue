<script setup lang="ts">
import RichText from './RichText.vue'

defineProps<{ title: string; items?: string[]; lesson?: string }>()
</script>

<template>
  <div v-if="items?.length">
    <h3>{{ title }}</h3>
    <ul><li v-for="(item, i) in items" :key="i"><RichText :text="item" :lesson="lesson" /></li></ul>
  </div>
</template>
