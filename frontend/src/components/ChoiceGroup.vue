<script setup lang="ts" generic="T extends string | number">
import { useId } from 'vue'

defineProps<{ legend: string; options: { value: T; label: string }[] }>()
const model = defineModel<T>({ required: true })
const name = useId()
</script>

<template>
  <fieldset>
    <legend>{{ legend }}</legend>
    <div>
      <label v-for="o in options" :key="o.value">
        <input v-model="model" type="radio" :name="name" :value="o.value" /><span>{{ o.label }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
fieldset { border: 0; padding: 0; margin: 0; }
legend { font-weight: 600; padding: 0; margin-bottom: 8px; }
div { display: flex; flex-wrap: wrap; gap: 8px; }
label { position: relative; cursor: pointer; }
input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
span { display: flex; align-items: center; min-height: 44px; padding: 8px 16px; border: 1px solid var(--line); border-radius: 23px; }
label:hover span { border-color: currentColor; }
input:checked + span { background: light-dark(#00463c, #ffd23f); color: light-dark(#fff, #0f211d); }
input:focus-visible + span { outline: 3px solid var(--coral); outline-offset: 2px; }
</style>
