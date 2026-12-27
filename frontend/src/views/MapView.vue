<script lang="ts">
/** Giữ lại dữ liệu lần xem trước để quay về bản đồ là thấy ngay, rồi mới tải bản mới. */
interface Visit { user?: number; groups: LessonGroup[]; stats: Stats | null; open: string[] }
const visit: { last?: Visit } = {}
</script>

<script setup lang="ts">
import RichText from '@/components/RichText.vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import AppPicture from '@/components/AppPicture.vue'
import StationArt from '@/components/StationArt.vue'
import MetroMap from '@/components/MetroMap.vue'
import RoadPicker from '@/components/RoadPicker.vue'
import { useChoice } from '@/composables/useChoice'
import { useAction } from '@/composables/useAction'
import { buildLines, lineColor, nextLesson } from '@/metro'
import { platform } from '@/platform'
import { atLevel, levelAfter, lessonLink, levels, toLevel } from '@/levels'
import { priorities } from '@/priorities'
import { roadNames, stagesOf, toRoad } from '@/roads'
import { matches } from '@/search'
import { useAuth } from '@/stores/auth'
import type { InterviewSession, LessonGroup, Stats } from '@/types'

const auth = useAuth()
const router = useRouter()
const { busy, error, act } = useAction()
const choice = useChoice()
/** Mức đang học: đổi mức thì bản đồ, ga tiếp theo và số ga đã qua đều tính theo mức đó. */
const learn = computed({ get: () => toLevel(choice.learn), set: (v) => (choice.learn = v) })
const last = visit.last?.user === auth.user?.id ? visit.last : undefined
const raw = ref<LessonGroup[]>(last?.groups ?? [])
const groups = computed(() => atLevel(raw.value, learn.value))
const stats = ref<Stats | null>(last?.stats ?? null)
const unfinished = ref<InterviewSession | null>(null)
/** Trên điện thoại, danh sách ga rất dài nên mỗi tuyến gập lại, chỉ mở sẵn tuyến đang học. */
const opened = ref<string[]>(last?.open ?? [])
const search = ref('')
const priority = ref<0 | 1 | 2 | 3>(0)

const load = () =>
  act(async () => {
    const [g, s, list] = await Promise.all([api.lessons(), auth.user ? api.stats().catch(() => null) : null, auth.user ? api.sessions().catch(() => null) : null])
    raw.value = g
    stats.value = s
    unfinished.value = list?.data.find((x) => x.status === 'in_progress') ?? null
    if (!opened.value.length) openCurrent()
  })
onMounted(load)
onUnmounted(() => (visit.last = raw.value.length ? { user: auth.user?.id, groups: raw.value, stats: stats.value, open: opened.value } : undefined))
const toggle = (key: string) => (opened.value = opened.value.includes(key) ? opened.value.filter((k) => k !== key) : [...opened.value, key])
const filtering = computed(() => Boolean(search.value.trim() || priority.value))

const lines = computed(() => buildLines(groups.value))
/** Có lộ trình thì ga tiếp theo và số ga đã qua chỉ tính trong lộ trình, theo đúng thứ tự của nó. */
const road = computed(() => toRoad(choice.road))
const stages = computed(() => stagesOf(groups.value, choice))
const all = computed(() => (stages.value.length ? stages.value : groups.value).flatMap((g) => g.lessons))
const next = computed(() => (stages.value.length ? all.value.find((l) => !l.completed) : nextLesson(groups.value)))
const stage = computed(() => stages.value.findIndex((s) => s.lessons.includes(current.value!)))
const onRoad = computed(() => (stages.value.length ? new Set(all.value.map((l) => l.slug)) : undefined))
const current = computed(() => next.value ?? all.value[0])
const line = computed(() => lines.value.find((l) => l.stations.some((s) => s.lesson === current.value)))
const done = computed(() => all.value.filter((l) => l.completed).length)
/** Danh sách bài: đi tự do thì xếp theo tuyến, có lộ trình thì xếp theo chặng. */
const sections = computed(() =>
  stages.value.length
    ? stages.value.map((s, i) => ({ key: `chang-${i}`, label: `${i + 1}. ${s.title}`, color: 'var(--fill)', lessons: s.lessons }))
    : groups.value.map((g) => ({ key: g.key, label: g.label, color: lineColor(g.key), lessons: g.lessons })),
)
function openCurrent() {
  const here = sections.value.find((s) => s.lessons.includes(current.value!))
  opened.value = here ? [here.key] : []
}
watch(() => [choice.road, choice.back, choice.front], openCurrent)
const lineOf = (slug: string) => groups.value.find((g) => g.lessons.some((l) => l.slug === slug))!.key
const shown = computed(() =>
  sections.value
    .map((g) => ({ ...g, total: g.lessons.length, done: g.lessons.filter((l) => l.completed).length, lessons: g.lessons.filter((l) => (!priority.value || l.priority === priority.value) && matches(search.value, l.title, l.what, ...l.terms)) }))
    .filter((g) => g.lessons.length),
)

const review = () =>
  act(async () => {
    const session = await api.createSession({ source: 'review', level: choice.level, question_count: 5 })
    await router.push({ name: 'session', params: { id: session.id } })
  })
</script>

<template>
  <section v-if="!current" class="band wash waiting">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở bản đồ…' }}</h1>
      <p v-if="error"><button class="go" @click="load">Thử lại</button></p>
    </div>
  </section>

  <template v-else>
    <section class="band wash top">
      <RoadPicker :choice="choice" class="learn" />
      <div class="split">
        <div class="stack station">
          <p class="where"><i :style="{ background: lineColor(line!.key) }" />{{ next ? 'Ga tiếp theo' : `Bạn đã đi hết ${all.length} ga ở mức ${levels[learn].label}` }}, {{ stage < 0 ? `tuyến ${line!.name}` : `chặng ${stage + 1} trên ${stages.length}: ${stages[stage]!.title}` }}</p>
          <h1>{{ current.title }}</h1>
          <p class="what"><RichText :text="current.what" :lesson="current.slug" /></p>
          <p class="row">
            <button v-if="!next && levelAfter(learn)" type="button" class="go" @click="learn = levelAfter(learn)!">Lên mức {{ levels[levelAfter(learn)!].label }}</button>
            <RouterLink :to="lessonLink(current.slug, learn)" class="btn" :class="next ? 'go' : 'ghost'">{{ current.completed ? 'Học lại' : 'Vào ga học' }}</RouterLink>
            <RouterLink :to="{ name: 'practice', query: { mang: current.track, cap: levels[learn].interview } }" class="btn ghost">Phỏng vấn phần này</RouterLink>
          </p>
        </div>

        <RouterLink :to="lessonLink(current.slug, learn)" class="poster" tabindex="-1" aria-hidden="true"><StationArt :key="current.slug" :slug="current.slug" :line="line!.key" live /></RouterLink>

        <aside class="ticket">
          <template v-if="stats">
            <p class="head"><strong class="big">Vé hôm nay</strong><span class="streak"><AppPicture v-if="stats.activity.streak" name="fire" />{{ stats.activity.streak ? `Chuỗi ${stats.activity.streak} ngày` : 'Bắt đầu chuỗi mới' }}</span></p>
            <p v-if="unfinished" class="line"><span>Đang làm dở: {{ unfinished.title }}</span><RouterLink :to="`/phong/${unfinished.id}`" class="btn">Làm tiếp</RouterLink></p>
            <p class="line"><span>{{ stats.due_count ? `${stats.due_count} câu đến hạn ôn` : 'Không có câu đến hạn' }}</span><button v-if="stats.due_count" class="go" :disabled="busy" @click="review">Ôn ngay</button></p>
            <p class="line trip"><span>{{ done }} trên {{ all.length }} ga đã qua<template v-if="stages.length">, lộ trình {{ roadNames[road] }}</template></span><i><b :style="{ width: `${(done / all.length) * 100}%` }" /></i></p>
          </template>
          <template v-else>
            <p class="head"><strong class="big">Học, rồi bị hỏi như thật</strong></p>
            <p class="line"><span>{{ all.length }} ga {{ stages.length ? `trong lộ trình ${roadNames[road]}` : 'kiến thức' }}, đọc ngay không cần đăng nhập. Có tài khoản thì lưu được tiến độ và lịch ôn.</span></p>
            <p v-if="platform.accounts" class="line"><RouterLink to="/dang-ky" class="btn go">Tạo tài khoản</RouterLink></p>
          </template>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </aside>
      </div>
    </section>

    <section class="map">
      <MetroMap :lines="lines" :next="next?.slug" :level="learn" :only="onRoad" />
      <p class="mut">Bấm một ga để xem nó là gì và nối với bài nào. Ga tô đặc là đã qua, ga vàng là ga tiếp theo.<template v-if="onRoad"> Ga mờ nằm ngoài lộ trình của bạn, vẫn mở học được.</template></p>
    </section>

    <section class="band">
      <div class="stack">
        <div class="tools">
          <label>Tìm bài hoặc thuật ngữ<input v-model="search" type="search" name="search" placeholder="kafka, index, partition…" /></label>
          <ChoiceGroup v-model="priority" legend="Nên học lúc nào" :options="[{ value: 0, label: 'Tất cả' }, { value: 1, label: priorities[1] }, { value: 2, label: priorities[2] }, { value: 3, label: priorities[3] }]" />
        </div>
        <p v-if="!shown.length" role="status">Không có bài nào khớp. Thử từ khoá ngắn hơn hoặc chọn "Tất cả".</p>
        <div class="lines">
          <section v-for="g in shown" :key="g.key" :style="{ '--rail': g.color }">
            <h2>
              {{ g.label }} <small>{{ g.done }}/{{ g.total }}</small>
              <button v-if="!filtering" type="button" class="quiet fold" :aria-expanded="opened.includes(g.key)" :aria-label="`${opened.includes(g.key) ? 'Gập' : 'Mở'} ${stages.length ? 'chặng' : 'tuyến'} ${g.label}`" @click="toggle(g.key)">{{ opened.includes(g.key) ? 'Gập' : 'Mở' }}</button>
            </h2>
            <ul :class="{ folded: !filtering && !opened.includes(g.key) }">
              <li v-for="l in g.lessons" :key="l.slug" :class="{ done: l.completed }">
                <RouterLink :to="lessonLink(l.slug, learn)"><StationArt mini class="thumb" :slug="l.slug" :line="lineOf(l.slug)" /><strong>{{ l.title }}</strong><span class="mut">{{ l.completed ? 'Đã qua' : priorities[l.priority] }}</span></RouterLink>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </section>
  </template>
</template>

<style scoped>
.waiting { min-height: 60vh; }
.top { padding-block: clamp(22px, 3vw, 34px); }
.split { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.8fr) minmax(0, 1fr); gap: 24px clamp(20px, 3vw, 44px); align-items: center; }
.poster { transition: transform 0.2s; }
.poster:hover { transform: rotate(-1.5deg) scale(1.02); }
.thumb { width: 48px; aspect-ratio: 1.15; border-radius: 11px; flex: none; }
.station { gap: 12px; }
.learn { margin-bottom: 26px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
.station h1 { font-size: clamp(36px, 4.4vw, 56px); line-height: 0.98; letter-spacing: -0.025em; }
.where { font-weight: 600; display: flex; align-items: center; gap: 10px; }
.where i { width: 18px; height: 18px; border-radius: 6px; }
.what { font-size: 18px; max-width: 60ch; }
.ticket { background: var(--bg); border-radius: 18px; padding: 18px 22px; display: grid; gap: 12px; }
.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 12px; }
.head .big { font-size: 24px; }
.line { border-top: 2px dashed var(--line); padding-top: 12px; display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; }
.streak { display: flex; align-items: center; gap: 6px; }
.streak img { width: 26px; }
.trip i { flex: 1 1 90px; max-width: 170px; height: 10px; border-radius: 5px; background: var(--line); overflow: hidden; }
.trip b { display: block; height: 100%; background: var(--fill); }
.fold { display: none; }
.map { max-width: 1280px; margin-inline: auto; padding: 12px max(3vw, 16px) 0; }
.tools { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 16px 36px; }
.tools label:first-child { display: grid; gap: 8px; font-weight: 600; align-content: start; }
.tools input[type='search'] { font-weight: 400; }
.lines { columns: 3 280px; column-gap: 44px; margin-top: 20px; }
.lines section { break-inside: avoid; padding-bottom: 32px; }
h2 { font-size: 22px; }
small { font-weight: 500; font-size: 16px; color: var(--mut); }
ul { list-style: none; margin: 12px 0 0; padding: 0; }
li { margin: 0; position: relative; padding-left: 38px; }
li::before { content: ''; position: absolute; left: 9px; top: 0; bottom: 0; width: 8px; background: var(--rail); }
li:first-child::before { top: 50%; }
li:last-child::before { bottom: 50%; }
li:only-child::before { display: none; }
li::after { content: ''; position: absolute; left: 3px; top: calc(50% - 10px); width: 20px; height: 20px; border-radius: 50%; border: 4px solid var(--ink); background: var(--bg); }
li.done::after { background: var(--ink); }
li a { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 0 12px; align-items: center; min-height: 52px; padding: 6px 0; text-decoration: none; }
li a strong { text-wrap: balance; }
li a .mut { font-size: 15px; }
li a:hover strong { text-decoration: underline; }
@media (max-width: 1080px) { .split { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); } .ticket { grid-column: 1 / -1; } }
@media (max-width: 860px) { .map { display: none; } }
@media (max-width: 640px) { .split { grid-template-columns: minmax(0, 1fr); } .poster { order: -1; } .poster .art { aspect-ratio: 2.4; } }
@media (max-width: 640px) {
  h2 { display: flex; align-items: center; gap: 8px; position: relative; min-height: 52px; border-top: 1px solid var(--line); }
  h2::before { content: ''; width: 18px; height: 18px; border-radius: 6px; background: var(--rail); }
  .lines section { padding-bottom: 0; }
  h2 small, .fold { flex: none; white-space: nowrap; }
  .fold { display: flex; margin-left: auto; font: 500 16px 'Inter Variable', sans-serif; padding-inline: 12px; }
  /* Bấm đâu trên hàng tên tuyến cũng mở được. */
  .fold::after { content: ''; position: absolute; inset: 0; }
  ul { margin: 0 0 16px; }
  .folded { display: none; }
}
</style>
