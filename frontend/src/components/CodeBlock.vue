<script setup lang="ts">
import { computed, ref } from 'vue'
import RichText from './RichText.vue'
import type { Lesson } from '@/types'

const props = defineProps<{ code: NonNullable<Lesson['code']>; lesson: string }>()
const lines = computed(() => props.code.text.split('\n').map((text, i) => ({ text, note: props.code.notes.findIndex((n) => n.line === i + 1) + 1 })))
/** Rê chuột hoặc chạm vào lời giải thích nào thì dòng code ứng với nó sáng lên, và ngược lại. */
const active = ref(0)
</script>

<template>
  <div class="block">
    <!-- tabindex để người dùng bàn phím cuộn ngang được -->
    <pre tabindex="0" role="region" :aria-label="`Ví dụ ${code.language}`"><code><span v-for="(l, i) in lines" :key="i" class="line" :class="{ on: l.note && l.note === active, noted: l.note }" @mouseenter="active = l.note" @click="active = l.note"><i aria-hidden="true">{{ l.note || '' }}</i>{{ l.text || ' ' }}</span></code></pre>
    <ol v-if="code.notes.length" aria-label="Giải thích từng dòng">
      <li v-for="(n, i) in code.notes" :key="i" :class="{ on: active === i + 1 }" @mouseenter="active = i + 1" @click="active = i + 1"><b aria-hidden="true">{{ i + 1 }}</b><span><RichText :text="n.text" :lesson="lesson" /></span></li>
    </ol>
  </div>
</template>

<style scoped>
pre { margin: 0; padding: 14px 0; overflow-x: auto; border-radius: 16px 16px 0 0; background: #062825; color: #e9f3ef; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; }
code { display: grid; min-width: max-content; font: inherit; }
.line { display: block; height: 26px; line-height: 26px; padding: 0 20px 0 8px; white-space: pre; }
.noted { cursor: pointer; }
.line.on { background: #ffd23f38; }
i, ol b { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; font: 600 13px 'Inter Variable', sans-serif; }
i { margin-right: 10px; vertical-align: top; margin-top: 2px; visibility: hidden; }
.noted i { visibility: visible; background: #ffffff2e; }
.noted.on i, ol .on b { background: var(--sun); color: var(--night); }
ol { list-style: none; margin: 0; padding: 8px; background: var(--soft); border-radius: 0 0 16px 16px; }
li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 12px; margin: 0; padding: 8px 10px; border-radius: 10px; }
li.on { background: var(--bg); }
ol b { background: var(--line); margin-top: 2px; }
</style>
