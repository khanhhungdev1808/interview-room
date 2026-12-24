<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, type NewSession } from '@/api'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import { useAction } from '@/composables/useAction'
import { useDraft } from '@/composables/useDraft'
import { useStored } from '@/composables/useStored'
import { useAuth } from '@/stores/auth'
import type { Catalog, Language, Stats } from '@/types'

const auth = useAuth()
const router = useRouter()
const route = useRoute()
const { busy, error, act } = useAction()
const catalog = ref<Catalog | null>(null)
const stats = ref<Stats | null>(null)
const choice = useStored('choice', { track: 'vue', level: 2, question_count: 5, language: 'vi', seconds: 0 })
const preview = ref(0)
const jobDescription = useDraft('draft:jd')
const background = useDraft('draft:background')

const track = computed(() => catalog.value?.tracks.find((t) => t.value === choice.track) ?? catalog.value?.tracks[0])
const sample = computed(() => track.value?.questions[preview.value % (track.value.questions.length || 1)])
const language = computed<Language>(() => (catalog.value?.ai_enabled && choice.language === 'en' ? 'en' : 'vi'))
watch(() => choice.track, () => (preview.value = 0))

const load = () =>
  act(async () => {
    catalog.value = await api.catalog()
    // Từ một bài học bấm sang thì chọn sẵn mảng của bài đó.
    const wanted = catalog.value.tracks.find((t) => t.value === route.query.mang)
    if (wanted) choice.track = wanted.value
    // Dải nhắc ôn chỉ là phần thêm, lỗi ở đây không được chặn trang chủ.
    if (auth.user) stats.value = await api.stats().catch(() => null)
  })
onMounted(load)

const start = (extra: Pick<NewSession, 'source' | 'track' | 'job_description' | 'candidate_background'>) => {
  if (!auth.user) return router.push({ name: 'register' })
  return act(async () => {
    const session = await api.createSession({
      level: choice.level,
      question_count: choice.question_count,
      language: language.value,
      seconds_per_question: choice.seconds || null,
      ...extra,
    })
    if (extra.source === 'job_description') jobDescription.value = ''
    await router.push({ name: 'session', params: { id: session.id } })
  })
}
const startFromText = () => start({ source: 'job_description', job_description: jobDescription.value || undefined, candidate_background: background.value || undefined })
</script>

<template>
  <section v-if="!catalog" class="band deep empty">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở phòng…' }}</h1>
      <p v-if="error"><button class="go" @click="load">Thử lại</button></p>
    </div>
  </section>

  <template v-else>
    <section v-if="stats && (stats.due_count || stats.activity.streak)" class="today">
      <p>
        <strong v-if="stats.due_count">{{ stats.due_count }} câu đến hạn ôn hôm nay.</strong>
        <template v-if="stats.activity.streak">
          Bạn đã luyện {{ stats.activity.streak }} ngày liên tiếp{{ stats.activity.practiced_today ? '.' : ', làm một buổi để giữ chuỗi.' }}
        </template>
      </p>
      <button v-if="stats.due_count" :disabled="busy" @click="start({ source: 'review' })">Ôn ngay</button>
    </section>

    <section class="band deep">
      <div class="split">
        <div class="stack">
          <p class="say">Câu bạn có thể gặp: {{ track?.label }}, {{ sample?.topic }}</p>
          <h1 class="hero" :lang="language">{{ (language === 'en' && sample?.content_en) || sample?.content }}</h1>
          <p><button class="ghost" type="button" @click="preview++">Xem câu khác</button></p>
        </div>
        <form class="setup" @submit.prevent="start({ source: 'bank', track: choice.track })">
          <ChoiceGroup v-model="choice.track" class="full" legend="Mảng" :options="catalog.tracks" />
          <ChoiceGroup v-model="choice.level" class="full" legend="Cấp độ" :options="catalog.levels" />
          <ChoiceGroup v-model="choice.question_count" legend="Số câu" :options="[3, 5, 8].map((n) => ({ value: n, label: `${n}` }))" />
          <ChoiceGroup v-if="catalog.ai_enabled" v-model="choice.language" legend="Ngôn ngữ" :options="[{ value: 'vi', label: 'Việt' }, { value: 'en', label: 'Anh' }]" />
          <ChoiceGroup v-model="choice.seconds" class="full" legend="Thời gian mỗi câu" :options="[{ value: 0, label: 'Thoải mái' }, { value: 60, label: '1 phút' }, { value: 120, label: '2 phút' }, { value: 180, label: '3 phút' }]" />
          <button class="go full" :disabled="busy">Vào phòng phỏng vấn</button>
          <p v-if="error" class="error full" role="alert">{{ error }}</p>
          <p v-if="!catalog.ai_enabled" class="mut full">Máy chủ chưa có API key nên điểm chỉ ước lượng bằng từ khoá.</p>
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
      </form>
    </section>
  </template>
</template>

<style scoped>
.today { display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; justify-content: space-between; background: var(--lime); color: #10211d; padding: 10px max(5vw, 16px); }
.today button { border-color: #10211d; }
.split { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 24px clamp(24px, 5vw, 64px); align-items: center; }
.setup { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; background: var(--bg); color: var(--ink); border-radius: 14px; padding: clamp(18px, 2.4vw, 26px); }
.full { grid-column: 1 / -1; }
.empty { min-height: 60vh; }
h2 + p { margin-top: 10px; }
label { display: grid; gap: 6px; font-weight: 600; }
textarea { font-weight: 400; }
@media (max-width: 760px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
