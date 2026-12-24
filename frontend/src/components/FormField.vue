<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; errors?: string[] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <label>
    {{ label }}
    <input v-bind="$attrs" v-model="model" :aria-invalid="Boolean(errors?.length)" />
    <span v-if="errors?.length" class="error">{{ errors[0] }}</span>
  </label>
</template>

<style scoped>
label { display: grid; gap: 6px; font-weight: 600; }
input, .error { font-weight: 400; }
</style>
