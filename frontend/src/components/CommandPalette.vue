<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { api } from '@/api'
import { glossary, loadGlossary } from '@/glossary'
import { showTerm } from '@/help'
import { matches } from '@/search'
import { useAuth } from '@/stores/auth'

interface Item { label: string; hint: string; words: string; to?: RouteLocationRaw; run?: () => void }

const auth = useAuth()
const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const active = ref(0)
const loaded = ref<Item[]>([])
const failed = ref(false)

const pages = computed<Item[]>(() => [
  { label: 'Bản đồ kiến thức', hint: 'Trang', words: 'hoc bai', to: '/' },
  { label: 'Luyện phỏng vấn', hint: 'Trang', words: 'bat dau', to: '/luyen' },
  ...(auth.user ? [{ label: 'Tiến bộ', hint: 'Trang', words: 'diem lich su thong ke', to: '/tien-bo' }] : []),
])
/** Gõ một từ lạ là ra giải thích ngay, khỏi phải nhớ nó nằm ở bài nào. */
const terms = computed<Item[]>(() => (query.value.trim() ? (glossary.value?.entries ?? []).filter((e) => e.term !== e.lesson?.title).map((e) => ({ label: e.en ? `${e.term} (${e.en})` : e.term, hint: e.lesson ? `Giải thích, ${e.lesson.title}` : 'Giải thích', words: '', run: () => showTerm(e) })) : []))
/** Tên trùng với chữ đang gõ thì lên đầu, bài chỉ nhắc tới chữ đó thì xếp sau. */
const items = computed(() => {
  const found = [...pages.value, ...loaded.value, ...terms.value].filter((i) => matches(query.value, i.label, i.words))
  return [...found.filter((i) => matches(query.value, i.label)), ...found.filter((i) => !matches(query.value, i.label))].slice(0, 9)
})
watch(query, () => (active.value = 0))

async function load() {
  loadGlossary()
  if (loaded.value.length) return
  failed.value = false
  try {
    const [groups, catalog] = await Promise.all([api.lessons(), api.catalog()])
    loaded.value = [
      ...groups.flatMap((g) => g.lessons.map((l) => ({ label: l.title, hint: 'Bài học', words: [g.label, l.short, ...l.terms].join(' '), to: `/hoc/${l.slug}` }))),
      ...catalog.tracks.map((t) => ({ label: `Phỏng vấn ${t.label}`, hint: 'Luyện tập', words: '', to: { name: 'practice', query: { mang: t.value } } })),
    ]
  } catch {
    failed.value = true
  }
}
async function open() {
  if (dialog.value?.open) return
  query.value = ''
  dialog.value?.showModal()
  await nextTick()
  input.value?.focus()
  load()
}
function choose(item?: Item) {
  if (!item) return
  dialog.value?.close()
  if (item.run) item.run()
  else router.push(item.to!)
}
function move(step: number) {
  active.value = (active.value + step + items.value.length) % (items.value.length || 1)
}
function shortcut(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open()
  }
}
onMounted(() => addEventListener('keydown', shortcut))
onUnmounted(() => removeEventListener('keydown', shortcut))
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" aria-label="Tìm nhanh" @click.self="dialog?.close()">
    <div class="box">
      <input
        ref="input" v-model="query" type="text" role="combobox" aria-label="Tìm bài học, thuật ngữ, mảng phỏng vấn hoặc trang" aria-expanded="true" aria-controls="ket-qua"
        :aria-activedescendant="items.length ? `kq-${active}` : undefined" placeholder="Tìm bài học, thuật ngữ, mảng phỏng vấn…" autocomplete="off"
        @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="choose(items[active])"
      />
      <ul id="ket-qua" role="listbox" aria-label="Kết quả">
        <li v-for="(item, i) in items" :id="`kq-${i}`" :key="`${item.hint} ${item.label} ${i}`" role="option" :aria-selected="i === active" @mousemove="active = i" @click="choose(item)">
          <span>{{ item.label }}</span><span class="hint">{{ item.hint }}</span>
        </li>
      </ul>
      <p v-if="failed" class="error">Chưa tải được danh sách bài. Đóng rồi mở lại để thử tiếp.</p>
      <p v-else-if="!items.length" class="mut">Không thấy gì khớp với "{{ query }}".</p>
      <p class="foot"><span class="mut keys">Mũi tên để chọn, Enter để mở</span><button type="button" class="quiet" @click="dialog?.close()">Đóng</button></p>
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(600px, calc(100vw - 32px)); max-height: 80vh; margin: 10vh auto auto; padding: 0; border: 0; border-radius: 20px; background: var(--bg); color: var(--ink); }
dialog::backdrop { background: #0f211dbf; }
.box { padding: 16px; }
input { font-size: 18px; min-height: 54px; }
ul { list-style: none; margin: 10px 0 0; padding: 0; }
li { margin: 0; display: flex; justify-content: space-between; gap: 16px; align-items: center; min-height: 46px; padding: 6px 14px; border-radius: 12px; cursor: pointer; }
li[aria-selected='true'] { background: var(--tint); font-weight: 600; }
.hint { font-size: 15px; font-weight: 400; }
p { padding: 12px 14px 4px; }
.foot { display: flex; align-items: center; justify-content: space-between; padding: 6px 0 0 14px; }
@media (hover: none), (max-width: 640px) { .keys { visibility: hidden; } }
</style>
