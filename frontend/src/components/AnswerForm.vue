<script setup lang="ts">
import RichText from './RichText.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useDraft } from '@/composables/useDraft'
import { useSpeech } from '@/composables/useSpeech'
import { useStopwatch } from '@/composables/useStopwatch'
import { clock } from '@/format'
import type { Language, SessionQuestion } from '@/types'

const props = defineProps<{ question: SessionQuestion; language: Language; limit: number | null; busy: boolean; error: string; focusOn?: string; /** Đang sửa bài đã có điểm: chỉ được giữ bản cũ, không được bỏ qua kẻo điểm về 0. */ revising?: boolean }>()
const emit = defineEmits<{ typing: []; submit: [content: string, seconds: number]; skip: [seconds: number]; cancel: [] }>()

const text = useDraft(`draft:answer:${props.question.id}`, props.question.answer?.content ?? '')
const { supported, listening, speechError, toggle, stop } = useSpeech(text, props.language)
const { elapsed, remaining, reset } = useStopwatch(`start:${props.question.id}:${props.question.answer ? 'lai' : 'dau'}`, props.limit, timeUp)
const showHint = ref(false)
const notice = ref('')

const box = ref<HTMLTextAreaElement>()
watch([text, listening], () => emit('typing'))
/** Từ nút "Sửa chỗ này": bôi đen đúng đoạn cần viết lại. */
onMounted(() => {
  // Máy có chuột thì gõ được ngay. Điện thoại thì không tự bật bàn phím che mất câu hỏi.
  if (matchMedia?.('(hover: hover)').matches) box.value?.focus({ preventScroll: true })
  const start = props.focusOn ? text.value.indexOf(props.focusOn) : -1
  if (start < 0) return
  box.value?.focus()
  box.value?.setSelectionRange(start, start + props.focusOn!.length)
})

const words = computed(() => text.value.split(/\s+/).filter(Boolean).length)
const status = computed(() => props.error || notice.value || speechError.value)
const seconds = () => Math.min(7200, elapsed.value)

function submit() {
  if (props.busy) return
  const content = text.value.trim()
  if (!content) return void (notice.value = 'Hãy viết vài ý trước khi nộp.')
  stop()
  reset()
  emit('submit', content, seconds())
}
function skip() {
  stop()
  reset()
  emit('skip', seconds())
}
function cancel() {
  stop()
  reset()
  emit('cancel')
}
/** Hết giờ thì nộp đúng những gì đã viết, giống phỏng vấn thật. */
function timeUp() {
  if (text.value.trim()) submit()
  else if (props.revising) cancel()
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
      id="answer" ref="box" v-model="text" rows="4" maxlength="5000" :lang="language"
      :placeholder="language === 'en' ? 'Answer in English as if you were speaking to the interviewer.' : 'Trả lời như đang nói với người phỏng vấn. Khoảng 1 đến 2 phút là vừa.'"
      @keydown.ctrl.enter="submit" @keydown.meta.enter="submit"
    />
    <div class="row">
      <button class="go" :disabled="busy" aria-keyshortcuts="Control+Enter">Nộp câu trả lời <kbd aria-hidden="true">Ctrl Enter</kbd></button>
      <button v-if="supported" type="button" :aria-pressed="listening" :aria-label="listening ? 'Dừng ghi' : 'Trả lời bằng giọng nói'" @click="toggle">{{ listening ? 'Dừng ghi' : 'Nói' }}<span v-if="!listening" class="wide">&nbsp;thay vì gõ</span></button>
      <button v-if="question.hint" type="button" @click="showHint = true">Gợi ý</button>
      <button v-if="revising" type="button" class="quiet" :disabled="busy" @click="cancel">Thôi, giữ kết quả cũ</button>
      <button v-else type="button" class="quiet" :disabled="busy" @click="skip">Bỏ qua</button>
      <span class="mut count">{{ words }} từ</span>
    </div>
    <p v-if="showHint" class="model">Hãy nói tới: <RichText :text="question.hint ?? ''" :lesson="question.lesson ?? undefined" /></p>
    <p v-if="status" class="error" role="alert">{{ status }}</p>
    <p v-if="limit" class="mut">Hết giờ, bài đang viết sẽ tự nộp. Chưa viết gì thì {{ revising ? 'giữ kết quả cũ' : 'câu bị tính là bỏ qua' }}.</p>
  </form>
</template>

<style scoped>
form { background: #2b1d2f; color: #fff6ea; border-radius: 24px; padding: 18px 22px 20px; gap: 12px; }
.head { justify-content: space-between; }
.left { font-weight: 600; font-variant-numeric: tabular-nums; }
.count { margin-left: auto; }
.mut { color: #d9c9d3; }
.error { color: #ffb3a3; }
textarea { background: #fff6ea; color: #2b1d2f; border: 0; border-radius: 16px; font-size: 18px; min-height: 116px; field-sizing: content; max-height: 40vh; }
textarea::placeholder { color: #6d5a68; }
button { border-color: #ffffff66; }
kbd { font: 500 13px 'Inter Variable', sans-serif; margin-left: 8px; opacity: 0.8; }
.quiet { border-color: transparent; color: #fff6ea; }
@media (hover: none), (max-width: 860px) { kbd, .count, .wide { display: none; } form { padding: 14px 16px 16px; } .row { gap: 8px; } button { padding-inline: 15px; } }
.go { background: var(--sun); border-color: var(--sun); color: var(--night); }
@media (max-width: 480px) { .go { flex: 1 0 100%; } }
.model { background: #45324b; --fill: #7fdcd0; --tint: #5c4664; }
</style>
