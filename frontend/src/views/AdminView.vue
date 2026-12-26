<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { api } from '@/api'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import FormField from '@/components/FormField.vue'
import { useAction } from '@/composables/useAction'
import type { BankQuestion, Catalog } from '@/types'

type Draft = Omit<BankQuestion, 'id' | 'key_points' | 'content_en'> & { id?: number; content_en: string; points: string }

const { busy, error, act } = useAction()
const saving = useAction()
const catalog = ref<Catalog | null>(null)
const questions = ref<BankQuestion[]>([])
const filter = reactive({ track: '', search: '', page: 1 })
const meta = ref({ last_page: 1, total: 0 })
const draft = ref<Draft | null>(null)

const trackLabel = (value: string) => catalog.value?.tracks.find((t) => t.value === value)?.label ?? value
const levelLabel = (value: number) => catalog.value?.levels.find((l) => l.value === value)?.label ?? value

let stale = false
const fetchPage = () =>
  act(async () => {
    catalog.value ??= await api.catalog()
    const page = await api.bank({ track: filter.track, search: filter.search, page: String(filter.page) })
    questions.value = page.data
    meta.value = page.meta
  })
/** Đổi bộ lọc lúc đang tải thì tải thêm một lượt, không thì danh sách lệch với bộ lọc. */
async function load() {
  stale = true
  if (busy.value) return
  while (stale) {
    stale = false
    await fetchPage()
  }
}
onMounted(load)
const search = () => ((filter.page = 1), load())
watch(() => filter.track, search)
const go = (step: number) => ((filter.page += step), load())

const blank = (): Draft => ({ track: filter.track || 'vue', difficulty: 1, topic: '', content: '', content_en: '', points: '', is_active: true })
const edit = (q?: BankQuestion) => {
  draft.value = q ? { ...q, content_en: q.content_en ?? '', points: q.key_points.join('\n') } : blank()
  window.scrollTo(0, 0)
}
const payload = ({ points, ...d }: Draft) => ({ ...d, content_en: d.content_en || null, key_points: points.split('\n').map((p) => p.trim()).filter(Boolean) })

async function save() {
  if (await saving.act(() => api.saveQuestion(payload(draft.value!)))) {
    draft.value = null
    await load()
  }
}
const toggle = (q: BankQuestion) => act(async () => Object.assign(q, await api.saveQuestion({ ...q, is_active: !q.is_active })))
</script>

<template>
  <section class="band">
    <form v-if="draft" class="stack" novalidate @submit.prevent="save">
      <h1>{{ draft.id ? 'Sửa câu hỏi' : 'Thêm câu hỏi' }}</h1>
      <ChoiceGroup v-if="catalog" v-model="draft.track" legend="Mảng" :options="catalog.tracks" />
      <ChoiceGroup v-if="catalog" v-model="draft.difficulty" legend="Cấp độ" :options="catalog.levels" />
      <FormField v-model="draft.topic" name="topic" label="Chủ đề" :errors="saving.fieldErrors.value.topic" />
      <FormField v-model="draft.content" name="content" label="Câu hỏi" :errors="saving.fieldErrors.value.content" />
      <FormField v-model="draft.content_en" name="content_en" label="Câu hỏi tiếng Anh (không bắt buộc)" lang="en" :errors="saving.fieldErrors.value.content_en" />
      <label class="points">Các ý cần có, mỗi dòng một ý, từ 2 đến 8 ý
        <textarea v-model="draft.points" name="points" rows="6" />
      </label>
      <p v-if="saving.error.value" class="error" role="alert">{{ saving.error.value }}</p>
      <p class="row"><button class="go" :disabled="saving.busy.value">Lưu câu hỏi</button><button type="button" @click="draft = null">Huỷ</button></p>
    </form>

    <div v-else class="stack">
      <div class="row head"><h1>Ngân hàng câu hỏi</h1><button class="go" @click="edit()">Thêm câu hỏi</button></div>
      <form class="row" role="search" @submit.prevent="search">
        <select v-model="filter.track" aria-label="Lọc theo mảng">
          <option value="">Mọi mảng</option>
          <option v-for="t in catalog?.tracks" :key="t.value" :value="t.value">{{ t.label }}</option>
        </select>
        <input v-model="filter.search" type="search" aria-label="Tìm câu hỏi" placeholder="Tìm theo nội dung hoặc chủ đề" />
        <button :disabled="busy">Tìm</button>
      </form>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p class="mut" role="status">{{ meta.total }} câu hỏi</p>
      <ul>
        <li v-for="q in questions" :key="q.id" :class="{ off: !q.is_active }">
          <div>
            <strong>{{ q.content }}</strong>
            <p class="mut">{{ trackLabel(q.track) }}, {{ levelLabel(q.difficulty) }}, {{ q.topic }}, {{ q.key_points.length }} ý{{ q.is_active ? '' : '. Đang ẩn' }}</p>
          </div>
          <span class="row"><button @click="edit(q)">Sửa</button><button :disabled="busy" @click="toggle(q)">{{ q.is_active ? 'Ẩn' : 'Hiện lại' }}</button></span>
        </li>
      </ul>
      <p v-if="meta.last_page > 1" class="row">
        <button :disabled="busy || filter.page <= 1" @click="go(-1)">Trang trước</button>
        <span>Trang {{ filter.page }} trên {{ meta.last_page }}</span>
        <button :disabled="busy || filter.page >= meta.last_page" @click="go(1)">Trang sau</button>
      </p>
    </div>
  </section>
</template>

<style scoped>
.head { justify-content: space-between; }
select { width: auto; }
input[type='search'] { flex: 1 1 240px; width: auto; }
ul { list-style: none; margin: 0; padding: 0; }
li { display: flex; flex-wrap: wrap; gap: 10px 24px; justify-content: space-between; align-items: center; margin: 0; padding: 14px 0; border-top: 1px solid var(--line); }
li > div { flex: 1 1 320px; }
.off strong { color: var(--mut); font-weight: 400; }
.points { display: grid; gap: 6px; font-weight: 600; }
textarea { font-weight: 400; }
</style>
