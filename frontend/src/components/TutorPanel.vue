<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api'
import AppPicture from './AppPicture.vue'
import TutorTurn from './TutorTurn.vue'
import { useAction } from '@/composables/useAction'
import { usePolling } from '@/composables/usePolling'
import { glossary, loadGlossary, split } from '@/glossary'
import { closeHelp, help } from '@/help'
import { useAuth } from '@/stores/auth'
import type { Explanation } from '@/types'

const auth = useAuth()
const route = useRoute()
const { busy, error, act } = useAction()
const panel = ref<HTMLElement>()
const thread = ref<HTMLElement>()
const asked = ref<Explanation[]>([])
const draft = ref('')
/** null là chưa biết máy chủ có AI hay không. */
const ai = ref<boolean | null>(null)

const asking = computed(() => help.tutor)
const ready = computed(() => Boolean(auth.user && ai.value))
const pending = computed(() => asked.value.find((a) => a.status === 'pending'))
/** Những câu hỏi trước lần mở này là về đoạn khác, xếp gọn lại để không lẫn với đoạn đang hỏi. */
const before = ref(0)
const older = computed(() => asked.value.slice(0, before.value))
const current = computed(() => asked.value.slice(before.value))
const last = computed(() => current.value[current.value.length - 1])
const ideas = computed(() => (last.value?.answer?.next.length ? last.value.answer.next : ['Giải thích đơn giản hơn giúp mình', 'Cho mình ví dụ trong một web thật', 'Vì sao lại cần cái này?']))
/** Không hỏi AI được thì vẫn có sẵn giải thích của những thuật ngữ nằm trong đoạn đó. */
const known = computed(() => split(glossary.value, asking.value?.passage ?? '', undefined).flatMap((p) => p.entry ?? []).slice(0, 5))

watch(asking, async (now, was) => {
  if (!now) return
  draft.value = ''
  error.value = ''
  loadGlossary()
  ai.value ??= await api.catalog().then((c) => c.ai_enabled, () => false)
  if (auth.user && (!was || was.lesson !== now.lesson)) asked.value = await api.explanations(now.lesson).catch(() => [])
  before.value = asked.value.length
  await toEnd()
  panel.value?.focus({ preventScroll: true })
})
// Sang bài khác thì đóng, vì câu trả lời gắn với chỗ đang đọc.
watch(() => route.path, () => (help.tutor = null))

async function toEnd() {
  await nextTick()
  thread.value?.scrollTo({ top: thread.value.scrollHeight })
}
const ask = (question: string) =>
  act(async () => {
    const { lesson, passage } = asking.value!
    asked.value.push(await api.explain({ lesson, passage: passage || undefined, question }))
    draft.value = ''
    // Nút câu gợi ý vừa bấm biến mất, nên phải đưa con trỏ về bảng này để bàn phím còn dùng được.
    await toEnd()
    if (!panel.value?.contains(document.activeElement)) panel.value?.focus({ preventScroll: true })
  })
usePolling(() => Boolean(pending.value), async () => {
  const fresh = await api.explanation(pending.value!.id)
  const i = asked.value.findIndex((a) => a.id === fresh.id)
  if (i >= 0 && fresh.status !== 'pending') {
    asked.value[i] = fresh
    // Đưa đầu câu trả lời vào tầm mắt, đừng cuộn thẳng xuống cuối.
    await nextTick()
    thread.value?.querySelector('li:last-child')?.scrollIntoView({ block: 'nearest' })
  }
})
</script>

<template>
  <aside v-if="asking" ref="panel" class="tutor" role="dialog" aria-label="Trợ giảng" tabindex="-1" @keydown.esc="closeHelp">
    <header>
      <AppPicture name="teacher" />
      <div><h2>Trợ giảng</h2><p class="mut">{{ asking.about }}</p></div>
      <button type="button" class="quiet x" aria-label="Đóng" @click="closeHelp">×</button>
    </header>

    <div ref="thread" class="thread">
      <details v-if="ready && older.length">
        <summary>{{ older.length }} câu bạn đã hỏi trong bài này</summary>
        <ul><li v-for="a in older" :key="a.id"><TutorTurn :turn="a" :lesson="asking.lesson" @retry="ask" /></li></ul>
      </details>

      <blockquote v-if="asking.passage" class="pre" tabindex="0" aria-label="Đoạn đang hỏi">{{ asking.passage }}</blockquote>

      <template v-if="ai !== null && !ready">
        <p v-if="known.length">Giải thích có sẵn cho những từ trong đoạn này:</p>
        <dl><template v-for="e in known" :key="e.term"><dt>{{ e.term }}</dt><dd>{{ e.what }} {{ e.does }}</dd></template></dl>
        <p v-if="ai" class="model">Muốn hỏi thêm bằng lời của bạn thì cần đăng nhập. <RouterLink :to="{ name: 'login', query: { tiep: route.fullPath } }">Đăng nhập</RouterLink></p>
        <p v-else class="model">Máy chủ này chưa bật AI nên chưa hỏi thêm được. Phần ví dụ đời thường và các bước trong bài vẫn đọc bình thường.</p>
      </template>

      <ul v-if="ready">
        <li v-for="a in current" :key="a.id"><TutorTurn :turn="a" :lesson="asking.lesson" @retry="ask" /></li>
      </ul>
    </div>

    <form v-if="ready" @submit.prevent="draft.trim() && ask(draft.trim())">
      <div v-if="!pending" class="ideas"><button v-for="i in ideas" :key="i" type="button" :disabled="busy" @click="ask(i)">{{ i }}</button></div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="ask">
        <textarea v-model="draft" rows="2" maxlength="500" aria-label="Câu hỏi của bạn" placeholder="Hỏi bằng lời của bạn, ví dụ: vậy khác gì với queue?" @keydown.enter.exact.prevent="!pending && draft.trim() && ask(draft.trim())" />
        <button class="go" :disabled="busy || Boolean(pending) || !draft.trim()">Hỏi</button>
      </div>
    </form>
  </aside>
</template>

<style scoped>
.tutor { position: fixed; z-index: 7; inset: 0 0 0 auto; width: min(440px, 100vw); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; background: var(--bg); color: var(--ink); border-left: 3px solid var(--ink); box-shadow: -10px 0 40px #0f211d33; animation: open 0.2s ease-out; }
.tutor:focus { outline: none; }
@keyframes open { from { transform: translateX(40px); opacity: 0; } }
header { display: grid; grid-template-columns: 52px minmax(0, 1fr) 44px; gap: 12px; align-items: center; padding: 12px 10px 12px 18px; border-bottom: 1px solid var(--line); }
h2 { font-size: 20px; }
header p { font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.x { width: 44px; min-height: 44px; padding: 0; font-size: 26px; line-height: 1; }
.thread { overflow-y: auto; padding: 16px 18px; display: grid; gap: 14px; align-content: start; grid-auto-rows: max-content; }
blockquote { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--warn-bg); font-size: 15px; max-height: 150px; overflow-y: auto; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 20px; }
li { margin: 0; }
summary { cursor: pointer; font-weight: 500; min-height: 32px; }
details ul { margin-top: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
dl { margin: 0; } dt { font-weight: 600; margin-top: 8px; } dd { margin: 2px 0 0; color: var(--mut); }
form { display: grid; gap: 10px; padding: 12px 18px 18px; border-top: 1px solid var(--line); }
.ideas { display: flex; flex-wrap: wrap; gap: 8px; }
.ideas button { min-height: 40px; padding: 6px 14px; font-size: 15px; font-weight: 500; text-align: left; border-width: 1px; }
.ask { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: end; }
textarea { min-height: 58px; }
@media (max-width: 640px) { .tutor { inset: auto 0 0; width: 100%; height: 86dvh; border: 0; border-top: 3px solid var(--ink); border-radius: 22px 22px 0 0; } @keyframes open { from { transform: translateY(60px); opacity: 0; } } }
</style>
