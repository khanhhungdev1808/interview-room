<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDraft } from '@/composables/useDraft'
import { useSpeech } from '@/composables/useSpeech'
import { useStopwatch } from '@/composables/useStopwatch'
import { clock } from '@/format'
import type { Language, SessionQuestion } from '@/types'

const props = defineProps<{ question: SessionQuestion; language: Language; limit: number | null; busy: boolean; error: string }>()
const emit = defineEmits<{ submit: [content: string, seconds: number]; skip: [seconds: number] }>()

const text = useDraft(`draft:answer:${props.question.id}`, props.question.answer?.content ?? '')
const { supported, listening, speechError, toggle, stop } = useSpeech(text, props.language)
const { elapsed, remaining, reset } = useStopwatch(`start:${props.question.id}:${props.question.answer ? 'lai' : 'dau'}`, props.limit, timeUp)
const showHint = ref(false)
const notice = ref('')

const words = computed(() => text.value.split(/\s+/).filter(Boolean).length)
const status = computed(() => props.error || notice.value || speechError.value)
const seconds = () => Math.min(7200, elapsed.value)

function submit() {
  if (props.busy) return
  const content = text.value.trim()
  if (!content) return void (notice.value = 'Hãy viết vài ý trước khi nộp, hoặc chọn Bỏ qua.')
  stop()
  reset()
  emit('submit', content, seconds())
}
function skip() {
  stop()
  reset()
  emit('skip', seconds())
}
/** Hết giờ thì nộp đúng những gì đã viết, giống phỏng vấn thật. */
function timeUp() {
  if (text.value.trim()) submit()
  else skip()
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <div class="row head">
      <label for="answer"><h3>Câu trả lời của bạn</h3></label>
      <span v-if="remaining !== null" class="left" :class="{ error: remaining <= 15 }" role="timer">Còn {{ clock(remaining) }}</span>
      <span v-else class="mut">{{ clock(elapsed) }}</span>
    </div>
    <textarea
      id="answer" v-model="text" rows="9" maxlength="5000" :lang="language"
      :placeholder="language === 'en' ? 'Answer in English as if you were speaking to the interviewer.' : 'Trả lời như đang nói với người phỏng vấn. Khoảng 1 đến 2 phút là vừa.'"
      @keydown.ctrl.enter="submit" @keydown.meta.enter="submit"
    />
    <div class="row">
      <button class="go" :disabled="busy">Nộp câu trả lời</button>
      <button v-if="supported" type="button" :aria-pressed="listening" @click="toggle">{{ listening ? 'Dừng ghi' : 'Trả lời bằng giọng nói' }}</button>
      <button v-if="question.hint" type="button" @click="showHint = true">Gợi ý</button>
      <button type="button" :disabled="busy" @click="skip">Bỏ qua</button>
      <span class="mut count">{{ words }} từ</span>
    </div>
    <p v-if="showHint" class="model">Hãy nói tới: {{ question.hint }}</p>
    <p v-if="status" class="error" role="alert">{{ status }}</p>
    <p v-if="limit" class="mut">Hết giờ, bài đang viết sẽ tự nộp. Chưa viết gì thì câu bị tính là bỏ qua.</p>
  </form>
</template>

<style scoped>
.head { justify-content: space-between; }
.left { font-weight: 600; font-variant-numeric: tabular-nums; }
.count { margin-left: auto; }
</style>
