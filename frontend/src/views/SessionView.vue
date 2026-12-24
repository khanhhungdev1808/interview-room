<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/api'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import AnswerForm from '@/components/AnswerForm.vue'
import InterviewerScene, { type Mood } from '@/components/InterviewerScene.vue'
import RideTrack from '@/components/RideTrack.vue'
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
const fixing = ref('')
const typing = ref(false)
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

const stops = computed(() => questions.value.map((q) => ({ label: q.topic, score: isFinal(q) ? (q.answer?.score ?? null) : null })))
const mood = computed<Mood>(() => (waiting.value ? 'think' : typing.value ? 'listen' : 'ask'))

/** Người phỏng vấn gật đầu khi bạn đang gõ hoặc nói, dừng một lúc thì thôi. */
let quiet: ReturnType<typeof setTimeout> | undefined
function heard() {
  typing.value = true
  clearTimeout(quiet)
  quiet = setTimeout(() => (typing.value = false), 2500)
}
onUnmounted(() => clearTimeout(quiet))
function redo(quote = '') {
  fixing.value = quote
  redoing.value = true
  window.scrollTo(0, 0)
}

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
    fixing.value = ''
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
        <p><RouterLink to="/luyen" class="btn go">Thử lại từ đầu</RouterLink></p>
      </template>
    </div>
  </section>

  <SessionResult v-else-if="session.status === 'completed'" :session="session" />

  <template v-else-if="current">
    <section v-if="isFinal(current) && !redoing" class="desk">
      <div class="inner">
        <RideTrack :stops="stops" :at="index" />
        <article class="paper">
          <p class="mut">Câu {{ index + 1 }} trên {{ questions.length }}, {{ current.topic }}</p>
          <h1 class="asked" :lang="session.language">{{ current.content }}</h1>
          <AnswerFeedback :key="current.id" :question="current" :busy="busy" @follow-up="followUp" @edit="redo" />
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </article>
        <div class="row actions">
          <button class="go" :disabled="busy" @click="next">{{ isLast ? 'Xem kết quả' : 'Câu tiếp theo' }}</button>
          <button :disabled="busy" @click="redo()">Sửa và nộp lại</button>
        </div>
      </div>
    </section>

    <section v-else class="room">
      <div class="scene"><InterviewerScene :mood="mood" /></div>
      <div class="inner">
        <RideTrack :stops="stops" :at="index" />
        <div class="bubble">
          <p>Câu {{ index + 1 }} trên {{ questions.length }}, {{ current.topic }}</p>
          <h1 :lang="session.language">{{ current.content }}</h1>
          <p v-if="voiceFor(session.language)"><button @click="read(current.content, session.language)">Nghe câu hỏi</button></p>
        </div>
        <div v-if="current.answer?.status === 'grading'" class="wait" role="status">
          <h2>Đang ghi nhận xét vào sổ…</h2>
          <p class="pre">{{ current.answer.content }}</p>
        </div>
        <AnswerForm
          v-else
          :key="current.id"
          :question="current"
          :language="session.language"
          :limit="session.seconds_per_question"
          :focus-on="fixing"
          :busy="busy"
          :error="error || (current.answer?.status === 'failed' ? 'Chưa chấm được câu này. Bài của bạn vẫn còn đây, bấm nộp để thử lại.' : '')"
          @typing="heard"
          @submit="submit"
          @skip="skip"
        />
      </div>
    </section>
  </template>
</template>

<style scoped>
.inner { max-width: 1200px; margin-inline: auto; }
.room { position: relative; background: #4a3560; color: #fff6ea; padding: 24px max(4vw, 16px) 28px; min-height: calc(100dvh - 66px); display: grid; }
.room .scene { position: absolute; inset: 0; overflow: hidden; }
.room .inner { position: relative; width: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: 26px; }
.bubble { align-self: start; width: min(560px, 48%); background: #fff6ea; color: #2b1d2f; border-radius: 28px 28px 8px 28px; padding: 26px 30px 28px; display: grid; gap: 12px; animation: pop 0.35s cubic-bezier(0.2, 1.3, 0.4, 1); }
.bubble h1 { font-size: clamp(24px, 2.6vw, 34px); line-height: 1.2; }
.bubble button { border-color: #2b1d2f; }
@keyframes pop { from { transform: scale(0.94) translateY(10px); opacity: 0; } }
.wait { background: #2b1d2f; border-radius: 24px; padding: 22px 26px; display: grid; gap: 10px; }
.desk { background: #8c4f3f; padding: 24px max(4vw, 16px) 36px; color: #fff6ea; min-height: calc(100dvh - 66px); }
.desk .inner { display: grid; gap: 24px; }
.paper { background: var(--bg); color: var(--ink); border-radius: 18px; padding: clamp(20px, 3.4vw, 44px); display: grid; gap: 16px; box-shadow: 10px 12px 0 #5f3329; }
.asked { font-size: 24px; margin-bottom: 10px; }
.actions .go { background: var(--sun); border-color: var(--sun); color: var(--night); }
.actions button { border-color: #fff6ea; }
@media (max-width: 860px) {
  .room { padding-top: 16px; min-height: 0; background: #8c4f3f; }
  .room .scene { inset: 0 0 auto; height: 330px; }
  .room .inner { gap: 16px; }
  .bubble { width: 100%; margin-top: 210px; border-radius: 28px 8px 28px 28px; }
  .paper { box-shadow: none; }
}
</style>
