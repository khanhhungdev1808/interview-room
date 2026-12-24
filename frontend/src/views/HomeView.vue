<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, type NewSession } from '@/api'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import { useDraft } from '@/composables/useDraft'
import { errorText } from '@/format'
import { useAuth } from '@/stores/auth'
import type { Catalog } from '@/types'

const auth = useAuth()
const router = useRouter()
const catalog = ref<Catalog | null>(null)
const choice = reactive({ track: 'vue', level: 2, question_count: 5 })
const preview = ref(0)
const jobDescription = useDraft('draft:jd')
const busy = ref(false)
const error = ref('')

const track = computed(() => catalog.value?.tracks.find((t) => t.value === choice.track))
const sample = computed(() => track.value?.questions[preview.value % (track.value.questions.length || 1)])
watch(() => choice.track, () => (preview.value = 0))

async function load() {
  error.value = ''
  try {
    catalog.value = await api.catalog()
  } catch (e) {
    error.value = errorText(e)
  }
}
onMounted(load)

async function start(extra: Pick<NewSession, 'source' | 'track' | 'job_description'>) {
  if (!auth.user) return router.push({ name: 'register' })
  busy.value = true
  error.value = ''
  try {
    const session = await api.createSession({ level: choice.level, question_count: choice.question_count, ...extra })
    if (extra.source === 'job_description') jobDescription.value = ''
    await router.push({ name: 'session', params: { id: session.id } })
  } catch (e) {
    error.value = errorText(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section v-if="!catalog" class="band deep empty">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở phòng…' }}</h1>
      <p v-if="error"><button class="go" @click="load">Thử lại</button></p>
    </div>
  </section>

  <template v-else>
    <section class="band deep">
      <div class="split">
        <div class="stack">
          <p class="say">Câu bạn có thể gặp: {{ track?.label }}, {{ sample?.topic }}</p>
          <h1 class="hero">{{ sample?.content }}</h1>
          <p><button class="ghost" type="button" @click="preview++">Xem câu khác</button></p>
        </div>
        <form class="setup stack" @submit.prevent="start({ source: 'bank', track: choice.track })">
          <ChoiceGroup v-model="choice.track" legend="Mảng" :options="catalog.tracks" />
          <ChoiceGroup v-model="choice.level" legend="Cấp độ" :options="catalog.levels" />
          <ChoiceGroup v-model="choice.question_count" legend="Số câu" :options="[3, 5, 8].map((n) => ({ value: n, label: `${n} câu` }))" />
          <button class="go" :disabled="busy">Vào phòng phỏng vấn</button>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <p v-if="!catalog.ai_enabled" class="mut">Máy chủ chưa có API key nên điểm chỉ ước lượng bằng từ khoá.</p>
        </form>
      </div>
    </section>

    <section v-if="catalog.ai_enabled" class="band">
      <form class="split" @submit.prevent="start({ source: 'job_description', job_description: jobDescription })">
        <div>
          <h2>Có tin tuyển dụng cụ thể?</h2>
          <p class="mut">Dán vào đây, AI sẽ soạn câu hỏi bám theo tin đó, với cấp độ và số câu bạn chọn ở trên.</p>
        </div>
        <div class="stack">
          <textarea v-model="jobDescription" rows="6" minlength="30" maxlength="8000" required aria-label="Nội dung tin tuyển dụng" placeholder="Yêu cầu: biết Laravel, Vue 3, MySQL, từng làm việc với REST API…" />
          <p><button :disabled="busy">Soạn câu hỏi từ tin này</button></p>
        </div>
      </form>
    </section>
  </template>
</template>

<style scoped>
.split { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 24px clamp(24px, 5vw, 64px); align-items: center; }
.setup { background: var(--bg); color: var(--ink); border-radius: 14px; padding: clamp(18px, 2.4vw, 28px); }
.empty { min-height: 60vh; }
h2 + p { margin-top: 10px; }
@media (max-width: 760px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
