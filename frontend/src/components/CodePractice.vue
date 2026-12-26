<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { api } from '@/api'
import CodeEditor from './CodeEditor.vue'
import RichText from './RichText.vue'
import { runTask, type Outcome } from '@/code/run'
import { clearDraft, readDraft, writeDraft } from '@/composables/useDraft'
import { askTutor } from '@/help'
import { useAuth } from '@/stores/auth'
import type { Lesson, Task } from '@/types'

const props = defineProps<{ lesson: Lesson }>()
const auth = useAuth()
const tasks = computed(() => props.lesson.tasks ?? [])
const at = ref(0)
const task = computed(() => tasks.value[at.value]!)

/** Code viết dở nằm trong trình duyệt tới khi máy chủ lưu xong. */
const draftOf = (id: string) => `draft:code:${props.lesson.slug}.${id}`
interface Work { code: string; saved: string; solved: boolean; hints: number; shown: boolean; outcome: Outcome | null }
const work = reactive<Record<string, Work>>({})
watch(() => props.lesson, () => {
  at.value = 0
  Object.keys(work).forEach((k) => delete work[k])
  tasks.value.forEach((t) => (work[t.id] = { code: readDraft(draftOf(t.id)) ?? t.code ?? t.starter, saved: t.code ?? t.starter, solved: Boolean(t.solved), hints: 0, shown: false, outcome: null }))
}, { immediate: true })
const now = computed(() => work[task.value.id]!)
watch(() => work[task.value.id]?.code, (code) => {
  if (code === undefined) return
  if (code === now.value.saved) clearDraft(draftOf(task.value.id))
  else writeDraft(draftOf(task.value.id), code)
}, { flush: 'sync' })
const running = ref(false)
const unsaved = ref(false)
const passed = computed(() => now.value.outcome && !now.value.outcome.broken && now.value.outcome.results.every((r) => r.state === 'pass'))
const solved = computed(() => tasks.value.filter((t) => work[t.id]!.solved).length)

async function run() {
  if (running.value) return
  const t = task.value
  const w = now.value
  running.value = true
  w.outcome = await runTask(t, w.code)
  running.value = false
  if (!w.outcome.broken && w.outcome.results.every((r) => r.state === 'pass')) w.solved = true
  // Lưu hỏng thì vẫn làm bài tiếp được, chỉ báo cho biết.
  if (!auth.user) return
  const code = w.code
  try {
    await api.practice(props.lesson.slug, t.id, { code, solved: w.solved })
    unsaved.value = false
    w.saved = code
    if (w.code === code) clearDraft(draftOf(t.id))
  } catch {
    unsaved.value = true
  }
}
const input = (t: Task, i: number) => {
  const test = t.tests[i]!
  return test.label ?? test.args!.map((a) => JSON.stringify(a)).join(', ')
}
const wanted = (t: Task, i: number) => (t.tests[i]!.expect ? '' : JSON.stringify(t.tests[i]!.expected))
const words = { pass: 'Đạt', fail: 'Sai', slow: 'Quá 3 giây', skipped: 'Chưa chạy tới' }
const stuck = () => {
  const w = now.value
  const bad = w.outcome?.results.findIndex((r) => r.state !== 'pass') ?? -1
  const said = w.outcome?.broken ? `Lỗi: ${w.outcome.broken.message}` : bad >= 0 ? `Test sai: ${input(task.value, bad)}. Cần ${wanted(task.value, bad)}, code trả về ${w.outcome!.results[bad]!.got ?? w.outcome!.results[bad]!.error}` : ''
  askTutor({ kind: 'mine', lesson: props.lesson.slug, about: `Bài ${task.value.title}`, passage: [`Đề: ${task.value.text}`, said, `Code của mình:\n${w.code}`].filter(Boolean).join('\n') })
}
</script>

<template>
  <div class="stack">
    <div>
      <h2>Viết code</h2>
      <p class="mut">Đã giải {{ solved }} trên {{ tasks.length }} bài. {{ auth.user ? 'Bài làm được lưu mỗi lần bấm Chạy.' : 'Code được giữ trên trình duyệt này. Đăng nhập để mở lại được ở máy khác.' }}</p>
    </div>
    <div v-if="tasks.length > 1" class="tabs" role="group" aria-label="Chọn bài">
      <button v-for="(t, i) in tasks" :key="t.id" type="button" :aria-pressed="i === at" @click="at = i">{{ t.title }}<span v-if="work[t.id]!.solved">, đã giải</span></button>
    </div>
    <div class="desk">
      <div class="stack brief">
        <h3>{{ task.title }}</h3>
        <p><RichText :text="task.text" :lesson="lesson.slug" /></p>
        <dl class="sample">
          <div v-for="i in Math.min(2, task.tests.length)" :key="i"><dt>{{ task.fn }}({{ input(task, i - 1) }})</dt><dd>trả về {{ wanted(task, i - 1) }}</dd></div>
        </dl>
        <ol v-if="now.hints" class="hints"><li v-for="h in task.hints.slice(0, now.hints)" :key="h"><RichText :text="h" :lesson="lesson.slug" /></li></ol>
        <p class="row">
          <button v-if="now.hints < task.hints.length" type="button" @click="now.hints++">{{ now.hints ? 'Gợi ý tiếp' : 'Gợi ý' }}</button>
          <button v-else type="button" :aria-expanded="now.shown" @click="now.shown = !now.shown">{{ now.shown ? 'Ẩn lời giải' : 'Xem lời giải' }}</button>
          <button type="button" class="quiet" @click="stuck">Hỏi trợ giảng</button>
        </p>
        <div v-if="now.shown" class="stack">
          <pre tabindex="0" role="region" aria-label="Lời giải mẫu"><code>{{ task.solution }}</code></pre>
          <p><RichText :text="task.why" :lesson="lesson.slug" /></p>
        </div>
      </div>
      <div class="stack">
        <CodeEditor :key="task.id" v-model="now.code" :label="`Code của bài ${task.title}`" @run="run" />
        <p class="row">
          <button type="button" class="go" :disabled="running" @click="run">{{ running ? 'Đang chạy…' : 'Chạy' }}</button>
          <button type="button" class="quiet" :disabled="now.code === task.starter" @click="now.code = task.starter">Viết lại từ đầu</button>
          <span class="mut keys">Ctrl Enter để chạy. Bấm Esc rồi Tab để ra khỏi ô code.</span>
        </p>
        <div class="results" role="status">
          <p v-if="now.outcome?.broken" class="error"><b>Code chưa chạy được<template v-if="now.outcome.broken.line">, dòng {{ now.outcome.broken.line }}</template>.</b> {{ now.outcome.broken.message }}</p>
          <template v-else-if="now.outcome">
            <p v-if="passed" class="win"><b>Đạt hết {{ task.tests.length }} test.</b> <RichText :text="task.why" :lesson="lesson.slug" /></p>
            <ul>
              <li v-for="(r, i) in now.outcome.results" :key="i" :class="r.state">
                <p><b>{{ words[r.state] }}</b> <code>{{ input(task, i) }}</code></p>
                <p v-if="r.state === 'fail'">{{ r.error ?? `Cần ${wanted(task, i) || 'kết quả khác'}, code trả về ${r.got}` }}</p>
                <p v-if="r.state === 'slow'">Vòng lặp không dừng, hoặc cách làm quá chậm với dữ liệu lớn.</p>
                <p v-if="r.logs" class="logs">console.log: {{ r.logs }}</p>
              </li>
            </ul>
          </template>
          <p v-if="unsaved" class="error">Chưa lưu được lên máy chủ, code vẫn còn trên trình duyệt này. Bấm Chạy lại khi có mạng.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs [aria-pressed='true'] { background: var(--tint); border-color: var(--fill); }
.desk { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 24px clamp(24px, 3vw, 44px); align-items: start; }
.brief { gap: 12px; }
.sample { margin: 0; display: grid; gap: 8px; font: 14px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; }
.sample div { background: var(--soft); border-radius: 12px; padding: 10px 14px; overflow-wrap: anywhere; }
dd { margin: 0; color: var(--mut); font-family: 'Inter Variable', sans-serif; }
.hints { margin: 0; padding-left: 22px; }
pre { margin: 0; padding: 14px 16px; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
.keys { font-size: 15px; }
.results { display: grid; gap: 10px; }
.results ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.results li { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--soft); overflow-wrap: anywhere; }
.results .fail, .results .slow { background: var(--bad-bg); }
.results .pass b { color: var(--ok); }
.results .skipped { color: var(--mut); }
.results code { font: 14px ui-monospace, SFMono-Regular, Consolas, monospace; }
.win { background: var(--good-bg); border-radius: 14px; padding: 14px 18px; }
.logs { white-space: pre-line; font-size: 15px; }
@media (max-width: 860px) { .desk { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { .keys { display: none; } }
</style>
