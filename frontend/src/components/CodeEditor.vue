<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { EditorView } from '@codemirror/view'

const props = defineProps<{ label: string }>()
const code = defineModel<string>({ required: true })
const emit = defineEmits<{ run: [] }>()
const box = ref<HTMLElement>()
const plain = ref(true)
let view: EditorView | null = null

/** Bộ soạn code khá nặng nên chỉ tải khi có bài cần tới. Trong lúc chờ, hoặc tải hỏng, vẫn gõ được vào ô thường. */
onMounted(async () => {
  try {
    const { createEditor } = await import('@/code/editor')
    if (!box.value) return
    view = createEditor(box.value, code.value, props.label, (text) => (code.value = text), () => emit('run'))
    plain.value = false
  } catch {
    plain.value = true
  }
})
onBeforeUnmount(() => view?.destroy())
watch(code, (text) => {
  if (view && view.state.doc.toString() !== text) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })
})
</script>

<template>
  <div class="editor">
    <textarea v-if="plain" v-model="code" :aria-label="label" spellcheck="false" rows="14" @keydown.ctrl.enter.prevent="emit('run')" />
    <div ref="box" />
  </div>
</template>

<style scoped>
.editor { border-radius: 16px; overflow: hidden; background: #062825; color: #e9f3ef; color-scheme: dark; }
textarea { border: 0; border-radius: 0; background: none; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; padding: 14px 16px; }
.editor :deep(.cm-editor) { min-height: 300px; max-height: 60vh; font-size: 14px; }
.editor :deep(.cm-scroller) { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; line-height: 1.7; }
.editor :deep(.cm-content) { padding: 12px 0; }
@media (max-width: 640px) { .editor :deep(.cm-editor) { min-height: 220px; font-size: 16px; } }
</style>
