<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { glossary, loadGlossary, split, type Entry, type Part } from '@/glossary'
import { showTerm } from '@/help'

/** Chữ thường nhưng bấm được vào thuật ngữ. Trang có nhiều đoạn thì tự cắt sẵn rồi truyền parts, để mỗi từ chỉ gạch chân một lần. */
const props = defineProps<{ text?: string; parts?: Part[]; lesson?: string }>()
onMounted(loadGlossary)
const shown = computed(() => props.parts ?? split(glossary.value, props.text ?? '', props.lesson))
const open = (e: Event, entry: Entry) => showTerm(entry, props.lesson, (e.currentTarget as HTMLElement).getBoundingClientRect())
</script>

<template>
  <template v-for="(p, i) in shown" :key="i"><button v-if="p.entry" type="button" class="term" :aria-label="`${p.text}, xem giải thích`" @click="open($event, p.entry)">{{ p.text }}</button><template v-else>{{ p.text }}</template></template>
</template>

<style scoped>
.term { display: inline; min-height: 0; padding: 0; border: 0; border-radius: 3px; font: inherit; color: inherit; text-align: inherit; background: none; text-decoration: underline dotted 2px; text-decoration-color: light-dark(#0f7a5f, #8fdcbc); text-underline-offset: 4px; }
.term:hover { background: light-dark(#dff5e6, #143a2a); }
</style>
