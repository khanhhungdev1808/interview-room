<script setup lang="ts">
import SectionIcon from './SectionIcon.vue'
import { askTutor } from '@/help'

defineProps<{ icon?: InstanceType<typeof SectionIcon>['$props']['name']; title: string; lesson: string; passage: string }>()
</script>

<template>
  <section>
    <div class="head">
      <h2><SectionIcon v-if="icon" :name="icon" />{{ title }}</h2>
      <button type="button" class="quiet" :aria-label="`Chưa hiểu phần ${title}`" @click="askTutor({ lesson, passage, about: title, kind: icon === 'code' ? 'code' : undefined })">Chưa hiểu?</button>
    </div>
    <slot />
  </section>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 8px; }
h2 { font-size: 22px; display: flex; align-items: center; gap: 12px; }
button { flex: none; text-decoration: underline; text-underline-offset: 4px; padding-inline: 10px; }
</style>
