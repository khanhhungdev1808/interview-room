<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import DemoNet from './DemoNet.vue'
import RichText from './RichText.vue'
import { demos } from '@/visuals'
import type { Field, Frame } from '@/visuals/types'

/** Trình phát từng bước: hình, lời giải thích và dòng code đang chạy đi cùng nhau, đổi được dữ liệu vào. */
const props = defineProps<{ lesson: string }>()
const list = computed(() => demos[props.lesson] ?? [])
const which = ref(0)
const demo = computed(() => list.value[which.value]!)

const typed = reactive<Record<string, string>>({})
const problem = ref('')
const frames = ref<Frame[]>([])
const at = ref(0)
const playing = ref(false)
const frame = computed(() => frames.value[at.value]!)

function read(f: Field): unknown {
  const raw = typed[f.name]!.trim()
  if (f.kind === 'text') return raw.slice(0, f.max).toLocaleUpperCase('vi') === raw.toLocaleUpperCase('vi') ? raw : raw.slice(0, f.max)
  if (f.kind === 'choice') return raw
  const numbers = raw.split(/[\s,;]+/).filter(Boolean).map(Number)
  if (!numbers.length || numbers.some((n) => !Number.isInteger(n) || Math.abs(n) > 9999)) throw new Error(`${f.label}: nhập số nguyên${f.kind === 'numbers' ? ', cách nhau bằng dấu phẩy' : ''}.`)
  if (f.kind === 'number') return numbers[0]
  if (f.max && numbers.length > f.max) throw new Error(`${f.label}: tối đa ${f.max} số cho dễ nhìn.`)
  return f.sort ? numbers.sort((a, b) => a - b) : numbers
}
function build() {
  playing.value = false
  try {
    const values = Object.fromEntries(demo.value.fields.map((f) => [f.name, read(f)])) as never
    const wrong = demo.value.fields.map((f) => f.check?.(values)).find(Boolean)
    if (wrong) throw new Error(wrong)
    frames.value = demo.value.frames(values)
    at.value = 0
    problem.value = ''
  } catch (e) {
    problem.value = (e as Error).message
  }
}
watch(() => [props.lesson, which.value], ([lesson], old) => {
  if (old && lesson !== old[0]) which.value = 0
  demo.value?.fields.forEach((f) => (typed[f.name] = f.start))
  if (demo.value) build()
}, { immediate: true })

let timer: ReturnType<typeof setInterval> | undefined
watch(playing, (on) => {
  clearInterval(timer)
  if (!on) return
  if (at.value >= frames.value.length - 1) at.value = 0
  timer = setInterval(() => (at.value < frames.value.length - 1 ? at.value++ : (playing.value = false)), 2200)
})
onBeforeUnmount(() => clearInterval(timer))
const go = (to: number) => {
  playing.value = false
  at.value = Math.min(Math.max(0, to), frames.value.length - 1)
}
/** Cột cao thấp theo giá trị, số âm vẫn vẽ được. */
const height = (v: string | number, cells: { v: string | number }[]) => {
  const all = cells.map((c) => Number(c.v))
  const low = Math.min(0, ...all)
  return `${12 + (88 * (Number(v) - low)) / (Math.max(...all) - low || 1)}%`
}
</script>

<template>
  <div v-if="demo" class="demo">
    <div v-if="list.length > 1" class="tabs" role="group" aria-label="Chọn cách làm">
      <button v-for="(d, i) in list" :key="d.title" type="button" :aria-pressed="i === which" @click="which = i">{{ d.title }}</button>
    </div>

    <div class="stage">
      <DemoNet v-if="frame.net" :net="frame.net" />
      <div v-for="(row, r) in frame.rows" :key="r" class="line" :class="{ beside: frame.rows!.length > 3 }">
        <p v-if="row.label" class="label">{{ row.label }}</p>
        <div>
          <ol :class="{ bars: row.bars }">
            <li v-for="(c, i) in row.cells" :key="i" :class="c.tone">
              <i v-if="row.bars" :style="{ height: height(c.v, row.cells) }" />
              <b>{{ c.v }}</b>
              <small v-if="c.sub !== undefined">{{ c.sub }}</small>
              <span v-if="row.pointers" class="pointer">{{ row.pointers.filter((p) => p.at === i).map((p) => p.name).join(', ') }}</span>
            </li>
            <li v-if="!row.cells.length" class="none">{{ row.empty }}</li>
          </ol>
        </div>
      </div>
      <dl v-if="frame.facts?.length"><div v-for="[name, value] in frame.facts" :key="name"><dt>{{ name }}</dt><dd>{{ value }}</dd></div></dl>
    </div>

    <p class="say" aria-live="polite"><RichText :text="frame.say" :lesson="lesson" /></p>

    <div class="controls">
      <button type="button" class="go" @click="playing = !playing">{{ playing ? 'Dừng' : at === frames.length - 1 ? 'Xem lại' : 'Tự chạy' }}</button>
      <button type="button" :disabled="at === 0" @click="go(at - 1)">Lùi</button>
      <button type="button" :disabled="at === frames.length - 1" @click="go(at + 1)">Tiến</button>
      <input type="range" min="0" :max="frames.length - 1" :value="at" aria-label="Bước" @input="go(Number(($event.target as HTMLInputElement).value))" />
      <span class="mut">Bước {{ at + 1 }}/{{ frames.length }}</span>
    </div>

    <div class="under">
      <pre tabindex="0" role="region" aria-label="Các bước dưới dạng code"><code><span v-for="(l, i) in demo.code" :key="i" :class="{ on: frame.line === i + 1 }">{{ l }}</span></code></pre>
      <form @submit.prevent="build">
        <label v-for="f in demo.fields" :key="f.name">{{ f.label }}
          <select v-if="f.kind === 'choice'" v-model="typed[f.name]" @change="build"><option v-for="o in f.options" :key="o">{{ o }}</option></select>
          <input v-else v-model="typed[f.name]" :inputmode="f.kind === 'number' ? 'numeric' : undefined" autocomplete="off" />
        </label>
        <button v-if="demo.fields.some((f) => f.kind !== 'choice')">Chạy với dữ liệu này</button>
        <p v-if="problem" class="error" role="alert">{{ problem }}</p>
      </form>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 14px; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs [aria-pressed='true'] { background: var(--tint); border-color: var(--fill); }
.stage { display: grid; gap: 14px; align-content: center; min-height: 190px; background: var(--soft); border-radius: 18px; padding: 18px 20px; }
.label { font-size: 15px; font-weight: 500; color: var(--mut); }
.beside { display: grid; grid-template-columns: 64px minmax(0, 1fr); align-items: center; }
.beside + .beside { margin-top: -6px; }
ol { list-style: none; margin: 0; padding: 4px 0; display: flex; flex-wrap: wrap; gap: 8px; }
li { margin: 0; display: grid; justify-items: center; align-content: start; gap: 3px; }
li b { display: grid; place-items: center; min-width: 46px; height: 46px; padding: 0 8px; border-radius: 12px; border: 2px solid var(--line); background: var(--bg); font-weight: 600; font-variant-numeric: tabular-nums; transition: background 0.25s, border-color 0.25s, opacity 0.25s; }
li small { font-size: 13px; color: var(--mut); }
.look b { background: var(--sun); border-color: var(--night); color: var(--night); }
.good b { background: var(--fill); border-color: var(--fill); color: light-dark(#fff, #06231f); }
.mark b { background: var(--warn-bg); border-color: light-dark(#8a6a00, #ffd23f); }
.off b { background: none; border-style: dashed; color: var(--mut); }
.none { color: var(--mut); min-height: 46px; align-content: center; }
.pointer { min-height: 22px; font-size: 14px; font-weight: 600; white-space: nowrap; }
.bars { height: 190px; align-items: end; flex-wrap: nowrap; }
.bars li { flex: 1 1 0; max-width: 54px; height: 100%; grid-template-rows: 1fr auto; }
.bars i { align-self: end; width: 100%; border-radius: 10px 10px 4px 4px; background: light-dark(#a9c7c1, #3a5a53); transition: height 0.25s, background 0.25s; }
.bars b { border: 0; background: none; min-width: 0; height: 26px; padding: 0; color: inherit; }
.bars .look i { background: var(--sun); }
.bars .good i { background: var(--fill); }
.bars .mark i { background: var(--coral); }
.bars .off i { opacity: 0.45; }
dl { margin: 0; display: flex; flex-wrap: wrap; gap: 6px 26px; }
dl div { display: flex; gap: 8px; align-items: baseline; }
dt { color: var(--mut); font-size: 15px; }
dd { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
.say { color: var(--ink); font-size: 18px; min-height: 3.2em; max-width: 70ch; }
.controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.controls button { min-width: 84px; }
.controls input { flex: 1 1 140px; width: auto; padding: 0; min-height: 44px; border: 0; background: none; accent-color: var(--fill); }
.controls span { min-width: 88px; text-align: right; font-variant-numeric: tabular-nums; }
.under { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 14px 20px; }
pre { margin: 0; padding: 12px 0; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; }
code { display: grid; min-width: max-content; font: inherit; }
code span { display: block; padding: 1px 18px; white-space: pre; }
code .on { background: #ffd23f38; box-shadow: inset 4px 0 var(--sun); }
form { display: grid; gap: 10px; align-content: start; }
form label { display: grid; gap: 4px; font-weight: 500; font-size: 15px; }
form button { justify-self: start; }
@media (max-width: 640px) { .under { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 480px) { .stage { padding: 14px; } ol:not(.bars) b { min-width: 40px; height: 42px; } .controls span { flex: 1; } }
</style>
