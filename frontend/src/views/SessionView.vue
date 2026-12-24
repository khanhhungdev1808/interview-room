<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import AnswerForm from '@/components/AnswerForm.vue'
import SessionResult from '@/components/SessionResult.vue'
import { useAction } from '@/composables/useAction'
import { usePolling } from '@/composables/usePolling'
import { clearDraft } from '@/composables/useDraft'
import { useReadAloud } from '@/composables/useReadAloud'
import type { InterviewSession, SessionQuestion } from '@/types'

const props = defineProps<{ id: number }>()

const session = ref<InterviewSession | null>(null)
const index = ref(0)
const redoing = ref(false)
const { busy, error, act } = useAction()
const { voiceFor, read, hush } = useReadAloud()

const questions = computed(() => session.value?.questions ?? [])
const current = computed(() => questions.value[index.value])
const isLast = computed(() => index.value === questions.value.length - 1)
const isFinal = (q?: SessionQuestion) => q?.answer?.status === 'graded' || q?.answer?.status === 'skipped'
const waiting = computed(
  () =>
    session.value?.status === 'preparing' ||
    session.value?.summary_status === 'pending' ||
    current.value?.answer?.status === 'grading' ||
    current.value?.answer?.follow_up?.status === 'grading',
)

async function load() {
  const fresh = await api.session(props.id)
  const hadQuestions = questions.value.length > 0
  session.value = fresh
  // Mở lại buổi dang dở thì đứng đúng ở câu đầu tiên chưa xong.
  if (!hadQuestions && fresh.questions?.length) {
    const open = fresh.questions.findIndex((q) => !isFinal(q))
    index.value = open === -1 ? fresh.questions.length - 1 : open
  }
}
usePolling(() => waiting.value, load)

onMounted(() => act(load))

function replace(q: SessionQuestion) {
  session.value!.questions![index.value] = q
}
const submit = (content: string, seconds: number) =>
  act(async () => {
    hush()
    const q = current.value!
    replace(await api.answer(props.id, q.id, { content, duration_seconds: seconds }))
    redoing.value = false
  })
const skip = (seconds: number) =>
  act(async () => {
    replace(await api.skip(props.id, current.value!.id, seconds))
    redoing.value = false
  })
const followUp = (content: string) => act(async () => replace(await api.followUp(props.id, current.value!.id, content)))
const next = () =>
  act(async () => {
    hush()
    if (isLast.value) {
      session.value = await api.complete(props.id)
      for (const q of questions.value) [`draft:answer:${q.id}`, `draft:follow:${q.id}`].forEach(clearDraft)
    }
    else index.value++
    window.scrollTo(0, 0)
  })
</script>

<template>
  <section v-if="!session" class="band">
    <div class="stack">
      <h2>{{ error || 'Đang mở buổi phỏng vấn…' }}</h2>
      <p v-if="error"><button @click="act(load)">Thử lại</button></p>
    </div>
  </section>

  <section v-else-if="session.status === 'preparing' || session.status === 'failed'" class="band deep">
    <div class="stack" role="status">
      <template v-if="session.status === 'preparing'">
        <h1 class="hero">AI đang soạn câu hỏi riêng cho bạn…</h1>
        <p class="say">Bạn có thể rời trang này, buổi vẫn được giữ trong phần Tiến bộ.</p>
      </template>
      <template v-else>
        <h1 class="hero">Chưa soạn được câu hỏi.</h1>
        <p><RouterLink to="/" class="btn go">Thử lại từ đầu</RouterLink></p>
      </template>
    </div>
  </section>

  <SessionResult v-else-if="session.status === 'completed'" :session="session" />

  <template v-else-if="current">
    <section class="band deep">
      <div class="stack">
        <div class="steps" aria-hidden="true"><i v-for="(q, i) in questions" :key="q.id" :class="{ done: i < index, now: i === index }" /></div>
        <p class="say">Câu {{ index + 1 }} trên {{ questions.length }}, {{ current.topic }}</p>
        <h1 class="hero" :lang="session.language">{{ current.content }}</h1>
        <p v-if="voiceFor(session.language)"><button class="ghost" @click="read(current.content, session.language)">Nghe câu hỏi</button></p>
      </div>
    </section>
    <section class="band">
      <div v-if="current.answer?.status === 'grading'" class="stack">
        <h3 role="status">Người phỏng vấn đang chấm…</h3>
        <p class="mut pre">{{ current.answer.content }}</p>
      </div>
      <div v-else-if="isFinal(current) && !redoing" class="stack">
        <AnswerFeedback :key="current.id" :question="current" :busy="busy" @follow-up="followUp" />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="row">
          <button class="go" :disabled="busy" @click="next">{{ isLast ? 'Xem kết quả' : 'Câu tiếp theo' }}</button>
          <button :disabled="busy" @click="redoing = true">Trả lời lại câu này</button>
        </div>
      </div>
      <AnswerForm
        v-else
        :key="current.id"
        :question="current"
        :language="session.language"
        :limit="session.seconds_per_question"
        :busy="busy"
        :error="error || (current.answer?.status === 'failed' ? 'Chưa chấm được câu này. Bài của bạn vẫn còn đây, bấm nộp để thử lại.' : '')"
        @submit="submit"
        @skip="skip"
      />
    </section>
  </template>
</template>

<style scoped>
.steps { display: flex; gap: 6px; margin-bottom: 8px; }
.steps i { flex: 1; height: 6px; border-radius: 3px; background: #ffffff33; }
.steps .done { background: var(--lime); }
.steps .now { background: var(--coral); }
</style>
