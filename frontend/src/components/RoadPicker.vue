<script setup lang="ts">
import { computed } from 'vue'
import ChoiceGroup from './ChoiceGroup.vue'
import { useChoice } from '@/composables/useChoice'
import { levelOptions, levels, toLevel } from '@/levels'
import { backends, frontends, roadOptions, toRoad, usesBackend, usesFrontend } from '@/roads'

const props = defineProps<{ choice: ReturnType<typeof useChoice> }>()
// Trang bản đồ giữ lựa chọn, ở đây chỉ đổi giá trị trên cùng object đó.
const choice = computed(() => props.choice)
const learn = computed({ get: () => toLevel(choice.value.learn), set: (v) => (choice.value.learn = v) })
const road = computed({ get: () => toRoad(choice.value.road), set: (v) => (choice.value.road = v) })
</script>

<template>
  <div class="picker">
    <ChoiceGroup v-model="road" legend="Lộ trình" :options="roadOptions" />
    <label v-if="usesBackend(road)">Ngôn ngữ backend
      <select v-model="choice.back"><option v-for="(b, key) in backends" :key="key" :value="key">{{ b.label }}</option></select>
    </label>
    <label v-if="usesFrontend(road)">Framework frontend
      <select v-model="choice.front"><option v-for="(f, key) in frontends" :key="key" :value="key">{{ f.label }}</option></select>
    </label>
    <div class="level">
      <ChoiceGroup v-model="learn" legend="Bạn đang học mức" :options="levelOptions" />
      <p class="mut">{{ levels[learn].aim }}</p>
    </div>
  </div>
</template>

<style scoped>
.picker { display: flex; flex-wrap: wrap; align-items: end; gap: 16px 36px; }
label { display: grid; gap: 8px; font-weight: 600; margin: 0; }
select { width: auto; min-height: 44px; padding: 8px 14px; font-weight: 400; }
.level { display: flex; flex-wrap: wrap; align-items: end; gap: 6px 16px; }
.level p { padding-bottom: 10px; font-size: 16px; }
@media (max-width: 640px) { .picker { column-gap: 14px; } label { flex: 1 1 150px; min-width: 0; } select { width: 100%; padding-inline: 10px; } .level p { padding-bottom: 0; } }
</style>
