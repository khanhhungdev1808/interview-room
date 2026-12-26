<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import { api } from '@/api'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import AnswerForm from '@/components/AnswerForm.vue'
import InterviewerScene, { type Mood } from '@/components/InterviewerScene.vue'
import RichText from '@/components/RichText.vue'
import RideTrack from '@/components/RideTrack.vue'
import SessionResult from '@/components/SessionResult.vue'
import { useAction } from '@/composables/useAction'
import { usePolling } from '@/composables/usePolling'
import { clearDraft } from '@/composables/useDraft'
import { useReadAloud } from '@/composables/useReadAloud'
import { focused } from '@/focus'
import { help } from '@/help'
import { onBeforeRouteLeave } from 'vue-router'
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

/** Còn bài nào ở máy chủ chưa xong, kể cả câu hỏi thêm của câu đã đi qua, thì còn phải tải lại. */
const pending = computed(() => waiting.value || questions.value.some((q) => q.answer?.status === 'grading' || q.answer?.follow_up?.status === 'grading'))

const stops = computed(() => questions.value.map((q) => ({ label: q.topic, score: isFinal(q) ? (q.answer?.score ?? null) : null })))
const mood = computed<Mood>(() => (waiting.value ? 'think' : typing.value ? 'listen' : 'ask'))

/** Người phỏng vấn gật đầu khi bạn đang gõ hoặc nói, dừng một lúc thì thôi. */
let quiet: ReturnType<typeof setTimeout> | undefined
function heard() {
  typing.value = true
  clearTimeout(quiet)
  quiet = setTimeout(() => (typing.value = false), 2500)
}
onUnmounted(() => {
  clearTimeout(quiet)
  clearTimeout(patience)
  focused.value = false
})
watchEffect(() => (focused.value = session.value?.status === 'in_progress'))
/** Chấm xong thì ô trả lời biến mất, đưa con trỏ tới bài chấm để người dùng bàn phím không bị lạc. */
const asked = ref<HTMLElement>()
watch(
  () => isFinal(current.value) && !redoing.value,
  async (final) => {
    if (!final) return
    await nextTick()
    if (document.activeElement === document.body) asked.value?.focus({ preventScroll: true })
  },
)
function redo(quote = '') {
  fixing.value = quote
  redoing.value = true
  window.scrollTo(0, 0)
}

/** Tăng mỗi khi dữ liệu trên màn hình vừa được đổi bởi một thao tác. */
let edits = 0
async function load() {
  const before = edits
  const fresh = await api.session(props.id)
  // Bản này được hỏi từ trước khi người dùng nộp bài, dùng nó thì bài vừa nộp biến mất khỏi màn hình.
  if (before !== edits) return
  // Soạn xong câu hỏi rồi mới bỏ tin tuyển dụng, vì AI lỗi thì người dùng cần nó để thử lại.
  if (session.value?.status === 'preparing' && fresh.status === 'in_progress') clearDraft('draft:jd')
  const hadQuestions = questions.value.length > 0
  session.value = fresh
  // Mở lại buổi dang dở thì đứng đúng ở câu đầu tiên chưa xong.
  if (!hadQuestions && fresh.questions?.length) {
    const open = fresh.questions.findIndex((q) => !isFinal(q))
    index.value = help.at?.session === props.id ? help.at.question : open === -1 ? fresh.questions.length - 1 : open
    help.at = null
  }
}
/** Đi học một từ rồi quay lại thì đứng đúng câu đang xem, còn rời đi chỗ khác thì lần sau vào câu chưa làm. */
onBeforeRouteLeave((to) => {
  help.at = to.name === 'lesson' ? { session: props.id, question: index.value } : null
})
usePolling(() => pending.value, load)
/** Máy chủ quên bật queue worker hoặc AI quá tải thì nói rõ, đừng để người dùng ngồi nhìn chữ "đang". */
const slow = ref(false)
let patience: ReturnType<typeof setTimeout> | undefined
watch(waiting, (on) => {
  clearTimeout(patience)
  slow.value = false
  if (on) patience = setTimeout(() => (slow.value = true), 45_000)
}, { immediate: true })

onMounted(() => act(load))

function replace(q: SessionQuestion) {
  edits++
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
/** Đổi ý, không sửa nữa: quay về bài đã chấm. Bản nháp vẫn còn nếu muốn sửa tiếp. */
function keepOld() {
  redoing.value = false
  fixing.value = ''
  error.value = ''
}
const followUp = (content: string) => act(async () => replace(await api.followUp(props.id, current.value!.id, content)))
const next = () =>
  act(async () => {
    hush()
    if (isLast.value) {
      session.value = await api.complete(props.id)
      edits++
      for (const q of questions.value) [`draft:answer:${q.id}`, `draft:follow:${q.id}`].forEach(clearDraft)
    }
    else index.value++
    window.scrollTo(0, 0)
  })
const retrySummary = () =>
  act(async () => {
    session.value = await api.retrySummary(props.id)
    edits++
  })
</script>

<template>
  <section v-if="!session" class="band">
    <div class="stack">
      <h2>{{ error || 'Đang mở buổi phỏng vấn…' }}</h2>
      <p v-if="error"><button @click="act(load)">Thử lại</button></p>
    </div>
  </section>

  <section v-else-if="session.status === 'preparing' || session.status === 'failed'" class="band wash">
    <div class="stack" role="status">
      <template v-if="session.status === 'preparing'">
        <h1 class="hero">AI đang soạn câu hỏi riêng cho bạn…</h1>
        <p class="say">Bạn có thể rời trang này, buổi vẫn được giữ trong phần Tiến bộ.<template v-if="slow"> Lần này lâu hơn bình thường, có thể máy chủ đang bận.</template></p>
      </template>
      <template v-else>
        <h1 class="hero">Chưa soạn được câu hỏi.</h1>
        <p><RouterLink to="/luyen" class="btn go">Thử lại từ đầu</RouterLink></p>
      </template>
    </div>
  </section>

  <SessionResult v-else-if="session.status === 'completed'" :session="session" :busy="busy" :error="error" @retry-summary="retrySummary" />

  <template v-else-if="current">
    <section v-if="isFinal(current) && !redoing" class="desk">
      <div class="inner">
        <RideTrack :stops="stops" :at="index" />
        <article class="paper">
          <p class="mut">Câu {{ index + 1 }} trên {{ questions.length }}, {{ current.topic }}</p>
          <h1 ref="asked" class="asked" tabindex="-1" :lang="session.language"><RichText :text="current.content" :lesson="current.lesson ?? undefined" /></h1>
          <AnswerFeedback :key="current.id" :question="current" :level="session.level" :busy="busy" @follow-up="followUp" @edit="redo" />
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </article>
        <div class="row actions">
          <button class="go" :disabled="busy" @click="next">{{ isLast ? 'Xem kết quả' : 'Câu tiếp theo' }}</button>
          <button :disabled="busy" @click="redo()">Sửa và nộp lại</button>
        </div>
      </div>
    </section>

    <section v-else class="room">
      <div class="stage">
        <div class="scene"><InterviewerScene :mood="mood" /></div>
        <div class="inner">
        <RideTrack :stops="stops" :at="index" />
        <div class="bubble">
          <p>Câu {{ index + 1 }} trên {{ questions.length }}, {{ current.topic }}</p>
          <h1 :lang="session.language">{{ current.content }}</h1>
          <p v-if="voiceFor(session.language)"><button @click="read(current.content, session.language)">Nghe câu hỏi</button></p>
        </div>
        </div>
      </div>
      <div class="table"><div class="inner">
        <div v-if="current.answer?.status === 'grading'" class="wait" role="status">
          <h2>Đang ghi nhận xét vào sổ…</h2>
          <p v-if="slow">Lần này lâu hơn bình thường. Bài đã được lưu, bạn có thể rời trang rồi quay lại xem sau.</p>
          <p class="pre">{{ current.answer.content }}</p>
        </div>
        <AnswerForm
          v-else
          :key="current.id"
          :question="current"
          :language="session.language"
          :limit="session.seconds_per_question"
          :focus-on="fixing"
          :revising="redoing"
          :busy="busy"
          :error="error || (current.answer?.status === 'failed' ? 'Chưa chấm được câu này. Bài của bạn vẫn còn đây, bấm nộp để thử lại.' : '')"
          @typing="heard"
          @submit="submit"
          @skip="skip"
          @cancel="keepOld"
        />
      </div></div>
    </section>
  </template>
</template>

<style scoped>
.inner { max-width: 1200px; margin-inline: auto; }
.room { background: #8c4f3f; color: #fff6ea; min-height: calc(100dvh - 66px); display: grid; grid-template-rows: 1fr auto; }
.stage { position: relative; min-height: 380px; padding: 22px max(4vw, 16px) 64px; }
.stage .inner { position: relative; display: grid; gap: 22px; }
.stage ol { max-width: 720px; }
.table .inner { width: 100%; }
.table { padding: 0 max(4vw, 16px) 24px; }
/* Tranh bám góc phải theo chiều cao, phần tường và mép bàn kéo dài sang trái cho vừa mọi cỡ màn hình. */
.scene { position: absolute; inset: 0; overflow: hidden; display: flex; justify-content: flex-end; background: linear-gradient(#523b69 88.4%, #b5694f 0 91%, #8c4f3f 0); }
.bubble { width: min(560px, 48%); background: #fff6ea; color: #2b1d2f; border-radius: 28px 28px 8px 28px; padding: 26px 30px 28px; display: grid; gap: 12px; animation: pop 0.35s cubic-bezier(0.2, 1.3, 0.4, 1); }
.bubble h1 { font-size: clamp(24px, 2.6vw, 34px); line-height: 1.2; }
.bubble button { border-color: #2b1d2f; }
@keyframes pop { from { transform: scale(0.94) translateY(10px); opacity: 0; } }
.wait { background: #2b1d2f; border-radius: 24px; padding: 22px 26px; display: grid; gap: 10px; }
.desk { background: #8c4f3f; padding: 24px max(4vw, 16px) 36px; color: #fff6ea; min-height: calc(100dvh - 66px); }
.desk .inner { display: grid; gap: 24px; }
.paper { background: var(--bg); color: var(--ink); border-radius: 18px; padding: clamp(20px, 3.4vw, 44px); display: grid; gap: 16px; }
.asked { font-size: 24px; margin-bottom: 10px; }
.actions { position: sticky; bottom: 0; z-index: 1; background: #8c4f3f; padding-block: 12px; margin-block: -10px -12px; }
.asked:focus { outline: none; }
.actions .go { background: var(--sun); border-color: var(--sun); color: var(--night); }
.actions button { border-color: #fff6ea; }
@media (max-width: 860px) {
  .room { min-height: calc(100dvh - 66px); grid-template-rows: auto 1fr; }
  .stage { min-height: 0; padding: 14px max(4vw, 16px) 16px; }
  .stage .inner { gap: 0; }
  .scene { bottom: auto; height: 212px; }
  .bubble { width: 100%; margin-top: 156px; border-radius: 22px 8px 22px 22px; padding: 16px 20px 18px; gap: 6px; }
  .bubble h1 { font-size: 22px; }
  .table { padding-bottom: 16px; }
}
</style>
