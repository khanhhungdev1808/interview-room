<script setup lang="ts">
import { computed, onScopeDispose, ref } from 'vue'
import { useDraft } from '@/composables/useDraft'
import { useSpeech } from '@/composables/useSpeech'
import { clock } from '@/format'
import type { SessionQuestion } from '@/types'

const props = defineProps<{ question: SessionQuestion; busy: boolean; error: string }>()
const emit = defineEmits<{ submit: [content: string, seconds: number]; skip: [seconds: number] }>()

const text = useDraft(`draft:answer:${props.question.id}`, props.question.answer?.content ?? '')
const { supported, listening, speechError, toggle, stop } = useSpeech(text)
const showHint = ref(false)
const notice = ref('')

const startedAt = Date.now()
const seconds = ref(0)
const elapsed = () => Math.min(7200, Math.round((Date.now() - startedAt) / 1000))
const timer = setInterval(() => (seconds.value = elapsed()), 1000)
onScopeDispose(() => clearInterval(timer))

const status = computed(() => props.error || notice.value || speechError.value)

function submit() {
  if (props.busy) return
  const content = text.value.trim()
  if (!content) return void (notice.value = 'Hãy viết vài ý trước khi nộp, hoặc chọn Bỏ qua.')
  stop()
  emit('submit', content, elapsed())
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <div class="row head">
      <label for="answer"><h3>Câu trả lời của bạn</h3></label>
      <span class="mut">{{ clock(seconds) }}</span>
    </div>
    <textarea id="answer" v-model="text" rows="9" maxlength="5000" placeholder="Trả lời như đang nói với người phỏng vấn. Khoảng 1 đến 2 phút là vừa." @keydown.ctrl.enter="submit" @keydown.meta.enter="submit" />
    <div class="row">
      <button class="go" :disabled="busy">Nộp câu trả lời</button>
      <button v-if="supported" type="button" @click="toggle">{{ listening ? 'Dừng ghi' : 'Trả lời bằng giọng nói' }}</button>
      <button v-if="question.hint" type="button" @click="showHint = true">Gợi ý</button>
      <button type="button" :disabled="busy" @click="emit('skip', elapsed())">Bỏ qua</button>
    </div>
    <p v-if="showHint" class="model">Hãy nói tới: {{ question.hint }}</p>
    <p v-if="status" class="error" role="alert">{{ status }}</p>
  </form>
</template>

<style scoped>
.head { justify-content: space-between; }
</style>
