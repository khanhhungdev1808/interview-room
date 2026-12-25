<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef, watch } from 'vue'
import { api } from '@/api'
import CommitGraph from './CommitGraph.vue'
import RichText from './RichText.vue'
import { drillDone, startDrill } from '@/git/drill'
import { layout } from '@/git/graph'
import { GitSim } from '@/git/sim'
import { askTutor } from '@/help'
import { useAuth } from '@/stores/auth'
import type { Lesson } from '@/types'

/** Sân tập: gõ lệnh vào một Git thu nhỏ, hình lịch sử đổi ngay theo từng lệnh. */
const props = defineProps<{ lesson: Lesson }>()
const auth = useAuth()
const drills = computed(() => props.lesson.drills ?? [])
const at = ref(0)
const drill = computed(() => drills.value[at.value]!)
const solved = reactive<Record<string, boolean>>({})

const sim = shallowRef(new GitSim())
const version = ref(0)
const lines = ref<{ command?: string; out: string; bad?: boolean; note?: string }[]>([])
const command = ref('')
const hints = ref(0)
const shown = ref(false)
const done = ref(false)
const unsaved = ref(false)
const past: string[] = []
let back = 0

function reset() {
  sim.value = startDrill(drill.value)
  lines.value = []
  command.value = ''
  hints.value = 0
  shown.value = done.value = false
  version.value++
}
watch(() => props.lesson, () => {
  at.value = 0
  drills.value.forEach((d) => (solved[d.id] = Boolean(d.solved)))
}, { immediate: true })
watch(drill, reset, { immediate: true })

const graph = computed(() => (void version.value, layout(sim.value)))
/** Ba chỗ một thay đổi đi qua trước khi thành commit. */
const places = computed(() => {
  void version.value
  const { staged, unstaged, untracked, conflicts } = sim.value.changes()
  return [
    { title: 'Thư mục làm việc', files: [...conflicts.map((f) => `${f} (conflict)`), ...unstaged.map((c) => `${c.file} (${c.kind === 'deleted' ? 'đã xoá' : 'đã sửa'})`), ...untracked.map((f) => `${f} (mới)`)] },
    { title: 'Vùng chuẩn bị', files: staged.map((c) => `${c.file} (${c.kind === 'deleted' ? 'xoá' : c.kind === 'new file' ? 'mới' : 'sửa'})`) },
  ]
})
const where = computed(() => (void version.value, sim.value.paused?.kind === 'rebase' ? 'đang rebase dở' : sim.value.paused ? `${sim.value.branch}, đang ${sim.value.paused.kind} dở` : (sim.value.branch ?? 'HEAD rời')))

const screen = ref<HTMLElement>()
async function run() {
  const text = command.value.trim()
  command.value = ''
  if (!text) return
  past.push(text)
  back = past.length
  if (text === 'clear') return void (lines.value = [])
  const r = sim.value.run(text)
  lines.value.push({ command: text, out: r.out, bad: !r.ok, note: r.note })
  version.value++
  if (!done.value && drillDone(drill.value, sim.value)) {
    done.value = solved[drill.value.id] = true
    if (auth.user) api.practice(props.lesson.slug, drill.value.id, { solved: true }).then(() => (unsaved.value = false), () => (unsaved.value = true))
  }
  await nextTick()
  screen.value?.scrollTo({ top: screen.value.scrollHeight })
}
function recall(step: number) {
  if (!past.length) return
  back = Math.min(Math.max(0, back + step), past.length)
  command.value = past[back] ?? ''
}
const field = ref<HTMLInputElement>()
function type(text: string) {
  command.value = text
  field.value?.focus()
}
const stuck = () => askTutor({ kind: 'mine', lesson: props.lesson.slug, about: `Bài ${drill.value.title}`, passage: `Đề: ${drill.value.text}\nCác lệnh mình đã gõ:\n${lines.value.map((l) => `$ ${l.command}\n${l.out}`).join('\n').slice(-1200) || 'chưa gõ lệnh nào'}` })
</script>

<template>
  <div class="stack">
    <div>
      <h2>Gõ lệnh Git</h2>
      <p class="mut">Đây là bản Git thu nhỏ chạy ngay trong trang, gõ sai thoải mái. Đã làm {{ drills.filter((d) => solved[d.id]).length }} trên {{ drills.length }} bài.</p>
    </div>
    <div v-if="drills.length > 1" class="tabs" role="group" aria-label="Chọn bài">
      <button v-for="(d, i) in drills" :key="d.id" type="button" :aria-pressed="i === at" @click="at = i">{{ d.title }}<span v-if="solved[d.id]">, đã làm</span></button>
    </div>
    <CommitGraph :graph="graph" />
    <div class="desk">
      <div class="stack brief">
        <h3>{{ drill.title }}</h3>
        <p><RichText :text="drill.text" :lesson="lesson.slug" /></p>
        <div class="places">
          <div v-for="p in places" :key="p.title"><h4>{{ p.title }}</h4><p v-if="!p.files.length" class="mut">không có gì</p><ul v-else><li v-for="f in p.files" :key="f">{{ f }}</li></ul></div>
        </div>
        <ol v-if="hints" class="hints"><li v-for="h in drill.hints.slice(0, hints)" :key="h">{{ h }}</li></ol>
        <pre v-if="shown" tabindex="0" role="region" aria-label="Lời giải"><code>{{ drill.solution.join('\n') }}</code></pre>
        <p class="row">
          <button v-if="hints < drill.hints.length" type="button" @click="hints++">{{ hints ? 'Gợi ý tiếp' : 'Gợi ý' }}</button>
          <button v-else type="button" :aria-expanded="shown" @click="shown = !shown">{{ shown ? 'Ẩn lời giải' : 'Xem lời giải' }}</button>
          <button type="button" @click="reset">Làm lại từ đầu</button>
          <button type="button" class="quiet" @click="stuck">Hỏi trợ giảng</button>
        </p>
      </div>
      <div class="stack">
        <div class="terminal">
          <div ref="screen" class="screen" tabindex="0" role="log" aria-label="Kết quả các lệnh">
            <p v-if="!lines.length" class="faint">Gõ git status để xem đang có gì.</p>
            <div v-for="(l, i) in lines" :key="i"><p class="typed">$ {{ l.command }}</p><pre v-if="l.out" :class="{ bad: l.bad }">{{ l.out }}</pre><p v-if="l.note" class="note">{{ l.note }}</p></div>
          </div>
          <form @submit.prevent="run">
            <label for="lenh-git">{{ where }} $</label>
            <input id="lenh-git" ref="field" v-model="command" aria-label="Gõ lệnh" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" @keydown.up.prevent="recall(-1)" @keydown.down.prevent="recall(1)" />
            <button>Chạy</button>
          </form>
        </div>
        <p class="quick" role="group" aria-label="Lệnh hay dùng"><button v-for="c in ['git status', 'git add .', 'git commit -m &quot;&quot;', 'git log --oneline', 'git diff', 'ls']" :key="c" type="button" @click="type(c)">{{ c }}</button></p>
        <div v-if="done" class="win" role="status">
          <p><b>Đúng rồi.</b> <RichText :text="drill.why" :lesson="lesson.slug" /></p>
          <p v-if="at < drills.length - 1"><button type="button" class="go" @click="at++">Bài tiếp: {{ drills[at + 1]!.title }}</button></p>
        </div>
        <p v-if="unsaved" class="error">Chưa lưu được là bạn đã làm xong bài này.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs [aria-pressed='true'] { background: var(--tint); border-color: var(--fill); }
.desk { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 24px clamp(24px, 3vw, 44px); align-items: start; }
.brief { gap: 14px; }
.places { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.places > div { background: var(--soft); border-radius: 14px; padding: 12px 14px; }
h4 { margin: 0 0 4px; font-size: 16px; }
.places ul { list-style: none; margin: 0; padding: 0; }
.places li { margin: 2px 0; font: 14px/1.4 ui-monospace, SFMono-Regular, Consolas, monospace; overflow-wrap: anywhere; }
.hints { margin: 0; padding-left: 22px; }
pre { margin: 0; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
.brief pre { padding: 14px 16px; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; }
.terminal { border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; color-scheme: dark; overflow: hidden; }
.screen { height: 300px; overflow-y: auto; padding: 14px 16px; display: grid; gap: 10px; align-content: start; }
.screen pre { white-space: pre-wrap; overflow-wrap: anywhere; color: #c5d8d2; }
.screen .bad { color: #ffb3a3; }
.typed { font-weight: 600; overflow-wrap: anywhere; }
.faint { color: #a9c0b9; }
.note { font: 500 15px/1.5 'Inter Variable', sans-serif; color: #ffe08a; margin-top: 4px; }
form { display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 16px; border-top: 1px solid #ffffff2e; }
label { flex: none; max-width: 45%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #8fe3d7; }
form input { flex: 1; min-height: 44px; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
form input:focus-visible { outline: 0; }
form:has(input:focus-visible) { box-shadow: inset 0 0 0 3px var(--coral); }
form button { flex: none; min-height: 40px; border-color: #ffffff59; font: 600 15px 'Inter Variable', sans-serif; }
.quick { display: flex; flex-wrap: wrap; gap: 6px; }
.quick button { min-height: 38px; padding: 4px 14px; font: 14px ui-monospace, SFMono-Regular, Consolas, monospace; border-width: 1px; }
.win { background: var(--good-bg); border-radius: 14px; padding: 14px 18px; display: grid; gap: 12px; }
@media (max-width: 860px) { .desk { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { form input { font-size: 16px; } .screen { height: 240px; } .quick button { min-height: 44px; } }
</style>
