<script setup lang="ts">
import { picture } from '@/art'

defineProps<{ name: string }>()
</script>

<template>
  <img :src="picture(name)" alt="" width="256" height="256" decoding="async" draggable="false" />
</template>

<style scoped>
img { display: block; width: 100%; height: auto; }
</style>
