<script setup lang="ts">
import { computed } from 'vue'
import RichText from './RichText.vue'
import { annotate } from '@/annotate'
import { glossary, split, type Entry } from '@/glossary'
import type { Answer } from '@/types'

const props = defineProps<{ answer: Answer; editable?: boolean; lesson?: string }>()
const emit = defineEmits<{ edit: [quote: string] }>()

/** Cắt cả bài một lượt để mỗi thuật ngữ chỉ gạch chân ở lần gặp đầu tiên. */
const segments = computed(() => {
  const seen = new Set<Entry>()
  const cut = (text = '') => split(glossary.value, text, props.lesson, seen)
  return annotate(props.answer.content ?? '', props.answer.feedback?.annotations).map((s) => ({ ...s, words: cut(s.text), comment: cut(s.note?.comment), fix: cut(s.note?.fix) }))
})
const marks = { good: ['+', 'Đúng'], wrong: ['−', 'Sai'], unclear: ['?', 'Chưa rõ'] } as const
</script>

<template>
  <ol>
    <li v-for="(s, i) in segments" :key="i" :class="s.note?.kind">
      <p class="line">
        <span class="mark" aria-hidden="true">{{ s.note ? marks[s.note.kind][0] : '' }}</span>
        <span class="pre"><span v-if="s.lead" class="lead">{{ `${s.lead} ` }}</span><RichText :parts="s.words" :lesson="lesson" /><span v-if="s.note" class="sr"> ({{ marks[s.note.kind][1] }})</span></span>
      </p>
      <div v-if="s.note && (s.note.comment || s.note.fix)" class="note">
        <p v-if="s.note.comment"><RichText :parts="s.comment" :lesson="lesson" /></p>
        <p v-if="s.note.fix" class="fix"><b>Nên nói:</b> <RichText :parts="s.fix" :lesson="lesson" /></p>
        <p v-if="editable && s.note.kind !== 'good'"><button type="button" @click="emit('edit', s.note.quote)">Sửa chỗ này</button></p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; font-size: 17px; }
li { margin: 0; border-radius: 10px; overflow: hidden; }
.line { display: grid; grid-template-columns: 26px minmax(0, 1fr); padding: 9px 14px; }
.mark { font-weight: 750; font-size: 19px; line-height: 1.4; }
.good .line { background: var(--good-bg); }
.wrong .line { background: var(--bad-bg); }
.unclear .line { background: var(--warn-bg); }
.note { margin-left: 26px; padding: 12px 16px 14px; border: 1px solid var(--line); border-top: 0; border-radius: 0 0 10px 10px; display: grid; gap: 10px; font-size: 16px; }
.lead { color: var(--mut); }
.fix { background: var(--soft); border-radius: 8px; padding: 10px 14px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
