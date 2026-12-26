<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, type NewSession } from '@/api'
import { artOfTrack } from '@/art'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import StationArt from '@/components/StationArt.vue'
import { useAction } from '@/composables/useAction'
import { useDraft } from '@/composables/useDraft'
import { useChoice } from '@/composables/useChoice'
import { useAuth } from '@/stores/auth'
import type { Catalog, Language } from '@/types'

const auth = useAuth()
const router = useRouter()
const route = useRoute()
const { busy, error, act } = useAction()
const catalog = ref<Catalog | null>(null)
const choice = useChoice()
const preview = ref(0)
const jobDescription = useDraft('draft:jd')
const background = useDraft('draft:background')

const track = computed(() => catalog.value?.tracks.find((t) => t.value === choice.track) ?? catalog.value?.tracks[0])
const sample = computed(() => track.value?.questions[preview.value % (track.value.questions.length || 1)])
const language = computed<Language>(() => (catalog.value?.ai_enabled && choice.language === 'en' ? 'en' : 'vi'))
const level = computed(() => catalog.value?.levels.find((l) => l.value === choice.level)?.label)
/** Không giới hạn giờ thì ước chừng 2 phút mỗi câu. */
const minutes = computed(() => Math.ceil((choice.question_count * (choice.seconds || 120)) / 60))
watch(() => choice.track, () => (preview.value = 0))

const load = () =>
  act(async () => {
    catalog.value = await api.catalog()
    // Từ một bài học bấm sang thì chọn sẵn mảng và cấp độ của bài đó.
    const wanted = catalog.value.tracks.find((t) => t.value === route.query.mang)
    if (wanted) choice.track = wanted.value
    const asked = catalog.value.levels.find((l) => l.value === Number(route.query.cap))
    if (asked) choice.level = asked.value
  })
onMounted(load)

/** Khung vừa bấm, để lỗi hiện đúng ở khung đó. */
const asked = ref<NewSession['source']>('bank')
const start = (extra: Pick<NewSession, 'source' | 'track' | 'job_description' | 'candidate_background'>) => {
  asked.value = extra.source
  if (!auth.user) return router.push({ name: 'register', query: { tiep: route.fullPath } })
  return act(async () => {
    const session = await api.createSession({
      level: choice.level,
      question_count: choice.question_count,
      language: language.value,
      seconds_per_question: choice.seconds || null,
      ...extra,
    })
    await router.push({ name: 'session', params: { id: session.id } })
  })
}
const startFromText = () => start({ source: 'job_description', job_description: jobDescription.value || undefined, candidate_background: background.value || undefined })
</script>

<template>
  <section v-if="!catalog" class="band wash empty">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở phòng…' }}</h1>
      <p v-if="error"><button class="go" @click="load">Thử lại</button></p>
    </div>
  </section>

  <template v-else>
    <section class="band wash tight">
      <div class="stack">
        <div class="ask">
          <StationArt :key="choice.track" v-bind="artOfTrack(choice.track)" live />
          <div>
            <p class="say">Câu bạn có thể gặp: {{ track?.label }}, {{ sample?.topic }}</p>
            <h1 :lang="language">{{ (language === 'en' && sample?.content_en) || sample?.content }}</h1>
          </div>
          <button class="ghost" type="button" @click="preview++">Xem câu khác</button>
        </div>
        <form class="setup" @submit.prevent="start({ source: 'bank', track: choice.track })">
          <ChoiceGroup v-model="choice.track" legend="Mảng" :options="catalog.tracks" />
          <div class="options">
            <ChoiceGroup v-model="choice.level" class="full" legend="Cấp độ" :options="catalog.levels" />
            <ChoiceGroup v-model="choice.question_count" legend="Số câu" :options="[3, 5, 8].map((n) => ({ value: n, label: `${n}` }))" />
            <ChoiceGroup v-if="catalog.ai_enabled" v-model="choice.language" legend="Ngôn ngữ" :options="[{ value: 'vi', label: 'Việt' }, { value: 'en', label: 'Anh' }]" />
            <ChoiceGroup v-model="choice.seconds" class="full" legend="Thời gian mỗi câu" :options="[{ value: 0, label: 'Thoải mái' }, { value: 60, label: '1 phút' }, { value: 120, label: '2 phút' }, { value: 180, label: '3 phút' }]" />
          </div>
          <div class="launch">
            <p><strong>{{ choice.question_count }} câu {{ track?.label }}</strong>, cấp {{ level }}, {{ choice.seconds ? 'tối đa' : 'khoảng' }} {{ minutes }} phút</p>
            <button class="go start" :disabled="busy">Vào phòng phỏng vấn</button>
            <p v-if="error && asked === 'bank'" class="error" role="alert">{{ error }}</p>
            <p v-if="!catalog.ai_enabled" class="mut">Ở đây chưa dùng được AI nên điểm chỉ ước lượng bằng từ khoá.</p>
          </div>
        </form>
      </div>
    </section>

    <section v-if="catalog.ai_enabled" class="band">
      <form class="stack" @submit.prevent="startFromText">
        <div>
          <h2>Bị hỏi về chính dự án và tin tuyển dụng của bạn</h2>
          <p class="mut">AI soạn câu hỏi riêng cho bạn, với cấp độ và số câu đã chọn ở trên. Điền một hoặc cả hai ô.</p>
        </div>
        <div class="cols">
          <label>Tin tuyển dụng
            <textarea v-model="jobDescription" name="job_description" rows="6" minlength="30" maxlength="8000" :required="!background" placeholder="Yêu cầu: biết Laravel, Vue 3, MySQL, từng làm việc với REST API…" />
          </label>
          <label>Dự án của bạn
            <textarea v-model="background" name="background" rows="6" minlength="30" maxlength="5000" :required="!jobDescription" placeholder="Web luyện thi TOEIC, tôi làm phần chấm bài và đăng nhập, dùng Vue và Laravel…" />
          </label>
        </div>
        <p><button :disabled="busy">Soạn câu hỏi cho tôi</button></p>
        <p v-if="error && asked === 'job_description'" class="error" role="alert">{{ error }}</p>
      </form>
    </section>
  </template>
</template>

<style scoped>
.ask { display: flex; gap: 16px 32px; justify-content: space-between; align-items: center; min-height: 92px; }
.ask > .art { width: 152px; flex: none; animation: swap 0.25s ease-out; }
.ask > div { flex: 1; }
@keyframes swap { from { transform: rotate(-5deg) scale(0.9); opacity: 0; } }
.ask h1 { font-size: clamp(22px, 2.7vw, 32px); margin-top: 6px; max-width: 34ch; }
.ask button { flex: none; }
.setup { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px clamp(24px, 4vw, 56px); background: var(--bg); color: var(--ink); border-radius: 20px; padding: clamp(18px, 2.4vw, 28px); }
.options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-content: start; }
.launch { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; justify-content: flex-end; border-top: 1px solid var(--line); padding-top: 18px; }
.launch > :first-child { margin-right: auto; }
.setup .start { padding-inline: 28px; }
.full { grid-column: 1 / -1; }
.tight { padding-block: 24px 32px; }
.empty { min-height: 60vh; }
h2 + p { margin-top: 10px; }
label { display: grid; gap: 6px; font-weight: 600; }
textarea { font-weight: 400; }
@media (max-width: 760px) {
  .setup { grid-template-columns: minmax(0, 1fr); }
  .ask { display: grid; grid-template-columns: 92px minmax(0, 1fr); align-items: start; }
  .ask > .art { width: 92px; }
  .ask button { grid-column: 2; justify-self: start; }
  /* Chọn xong ở đâu cũng bấm vào phòng được, không phải cuộn xuống cuối. */
  .launch { position: sticky; bottom: var(--tab); background: var(--bg); margin: 0 -18px -18px; padding: 12px 18px; border-radius: 0 0 20px 20px; }
  .start { width: 100%; }
}
</style>
