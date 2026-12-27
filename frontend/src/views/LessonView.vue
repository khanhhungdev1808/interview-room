<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api'
import LessonDeep from '@/components/LessonDeep.vue'
import LessonQuiz from '@/components/LessonQuiz.vue'
import CodePractice from '@/components/CodePractice.vue'
import GitPractice from '@/components/GitPractice.vue'
import StepDemo from '@/components/StepDemo.vue'
import { demos } from '@/visuals'
import CodeBlock from '@/components/CodeBlock.vue'
import LessonSection from '@/components/LessonSection.vue'
import RichText from '@/components/RichText.vue'
import SectionIcon from '@/components/SectionIcon.vue'
import StationArt from '@/components/StationArt.vue'
import StationStamp from '@/components/StationStamp.vue'
import { useAction } from '@/composables/useAction'
import { glossary, loadGlossary, split, type Entry } from '@/glossary'
import { askTutor, help } from '@/help'
import { levelAfter, levelNames, levels, lessonLink, atLevel, toLevel } from '@/levels'
import { priorities } from '@/priorities'
import { useAuth } from '@/stores/auth'
import { buildLines } from '@/metro'
import { useChoice } from '@/composables/useChoice'
import { roadNames, stagesOf, toRoad } from '@/roads'
import type { Lesson, LessonGroup } from '@/types'

const props = defineProps<{ slug: string }>()
const auth = useAuth()
const { error, act } = useAction()
const lesson = ref<Lesson | null>(null)
const route = useRoute()
/** Mức đang học nằm trên địa chỉ, nên tải lại trang hay bấm Quay lại đều đúng chỗ. */
const level = computed(() => toLevel(route.query.muc))
const deep = computed(() => (level.value === 'basic' ? undefined : lesson.value?.levels[level.value]))
const after = computed(() => levelAfter(level.value))
const passedLevel = (name: string) => Boolean(name === 'basic' ? lesson.value?.completed : lesson.value?.levels[name as 'junior']?.completed)

const raw = ref<LessonGroup[]>([])
const groups = computed(() => atLevel(raw.value, level.value))
/** Tuyến của bài này, để biết đang ở ga thứ mấy và đi tiếp ga nào. */
const line = computed(() => buildLines(groups.value).find((l) => l.stations.some((s) => s.lesson.slug === props.slug)))
const at = computed(() => line.value?.stations.findIndex((s) => s.lesson.slug === props.slug) ?? -1)
/** Đang theo lộ trình nghề thì đi tiếp theo lộ trình. Bài nằm ngoài lộ trình vẫn dẫn đường theo tuyến. */
const choice = useChoice()
const stages = computed(() => stagesOf(groups.value, choice))
const stage = computed(() => stages.value.findIndex((s) => s.lessons.some((l) => l.slug === props.slug)))
const walk = computed(() => (stage.value < 0 ? (line.value?.stations.map((s) => s.lesson) ?? []) : stages.value.flatMap((s) => s.lessons)))
const step = computed(() => walk.value.findIndex((l) => l.slug === props.slug))
const next = computed(() => walk.value[step.value + 1])
/** Các ga vẽ dưới tên bài: cả tuyến, hoặc chặng đang đi của lộ trình. */
const near = computed(() => stages.value[stage.value]?.lessons ?? walk.value)
const where = computed(() => (stage.value < 0 ? `tuyến ${line.value!.name}` : `chặng ${stage.value + 1}: ${stages.value[stage.value]!.title}`))

const load = () =>
  act(async () => {
    lesson.value = await api.lesson(props.slug)
    document.title = `${lesson.value.title} | DevMetro`
  })
onMounted(() => {
  load()
  // Thiếu danh sách này thì chỉ mất phần dẫn đường, bài học vẫn đọc được.
  api.lessons().then((g) => (raw.value = g), () => {})
})

const fresh = ref(false)
watch(level, () => (fresh.value = false))
const collected = computed(() => groups.value.flatMap((g) => g.lessons).filter((l) => l.completed).length)

/** Cắt cả bài một lượt để mỗi thuật ngữ chỉ gạch chân ở lần gặp đầu tiên. */
const rich = computed(() => {
  const l = lesson.value!
  const seen = new Set<Entry>()
  const cut = (text: string) => split(glossary.value, text, l.slug, seen)
  return { what: cut(l.what), does: cut(l.does), role: cut(l.role), steps: l.steps.map(cut), parts: (l.parts ?? []).map((p) => ({ ...p, rich: cut(p.text) })), say: cut(l.say.vi), caution: cut(l.caution), exercise: cut(l.exercise) }
})
const isDone = (slug: string) => groups.value.some((g) => g.lessons.some((l) => l.slug === slug && l.completed))

/** Bôi đen chỗ nào trong bài thì hiện nút hỏi đúng chỗ đó. */
const article = ref<HTMLElement>()
const picked = ref<{ text: string; code: boolean; left: number; top: number } | null>(null)
let settle: ReturnType<typeof setTimeout> | undefined
function selected() {
  clearTimeout(settle)
  settle = setTimeout(() => {
    const selection = getSelection()
    const text = selection?.toString().trim() ?? ''
    if (!selection?.rangeCount || text.length < 2 || !article.value?.contains(selection.getRangeAt(0).commonAncestorContainer)) return void (picked.value = null)
    const range = selection.getRangeAt(0)
    const box = range.getBoundingClientRect()
    const code = Boolean(range.startContainer.parentElement?.closest('pre') && range.endContainer.parentElement?.closest('pre'))
    picked.value = { text, code, left: Math.min(Math.max(12, box.left), innerWidth - 230), top: scrollY + box.bottom + 10 }
  }, 250)
}
function askSelected() {
  const { text, code } = picked.value!
  askTutor({ lesson: props.slug, passage: text, about: code ? 'Đoạn code bạn bôi đen' : 'Đoạn bạn bôi đen', kind: code ? 'code' : undefined })
  picked.value = null
}
onMounted(() => {
  loadGlossary()
  document.addEventListener('selectionchange', selected)
})
onUnmounted(() => {
  clearTimeout(settle)
  document.removeEventListener('selectionchange', selected)
})

function passed() {
  fresh.value = true
  if (!auth.user || !lesson.value) return
  const mine = raw.value.flatMap((g) => g.lessons).find((l) => l.slug === props.slug)
  if (deep.value) {
    deep.value.completed = true
    if (mine && !mine.levels.includes(level.value)) mine.levels.push(level.value)
  } else {
    lesson.value.completed = true
    if (mine) mine.completed = true
  }
}
</script>

<template>
  <section v-if="!lesson" class="band wash">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở bài…' }}</h1>
      <p v-if="error"><RouterLink to="/" class="btn go">Về bản đồ</RouterLink></p>
    </div>
  </section>

  <template v-else>
    <section class="band wash head">
      <div class="intro">
      <div class="stack">
        <p v-if="help.from"><RouterLink :to="help.from" class="btn go">Quay lại câu đang xem</RouterLink></p>
        <p class="say"><RouterLink to="/">Bản đồ</RouterLink>, <template v-if="line"><template v-if="stage >= 0">lộ trình {{ roadNames[toRoad(choice.road)] }}, </template>{{ where }}, ga {{ step + 1 }} trên {{ walk.length }}, </template>{{ passedLevel(level) ? 'đã xong' : priorities[lesson.priority].toLowerCase() }}</p>
        <h1 class="hero">{{ lesson.title }}</h1>
        <p v-if="deep" class="lead">{{ deep.goal }}</p>
        <p v-else class="lead"><RichText :parts="rich.what" :lesson="slug" /></p>
        <nav class="levels" aria-label="Mức học">
          <RouterLink v-for="n in levelNames" :key="n" :to="lessonLink(slug, n)" :class="{ on: n === level }" :aria-current="n === level ? 'page' : undefined">{{ levels[n].label }}<template v-if="passedLevel(n)"> (đã xong)</template></RouterLink>
        </nav>
        <p v-if="deep && !lesson.completed" class="mut">Phần này đi tiếp từ mức Cơ bản. Chưa học bài này bao giờ thì nên bắt đầu từ đó.</p>
        <p v-if="!deep && lesson.before.length" class="row before">Nên biết trước: <RouterLink v-for="b in lesson.before" :key="b.slug" :to="`/hoc/${b.slug}`">{{ b.title }}{{ isDone(b.slug) ? ' (đã qua)' : '' }}</RouterLink></p>
      </div>
        <StationArt v-if="line" :slug="slug" :line="line.key" live />
      </div>
      <nav v-if="line" class="rail" :aria-label="`Các ga trên ${where}`" :style="{ '--n': near.length }">
        <RouterLink v-for="l in near" :key="l.slug" :to="lessonLink(l.slug, level)" :class="{ done: l.completed }"><i />{{ l.short }}</RouterLink>
      </nav>
    </section>

    <section v-if="deep && level !== 'basic'" class="band"><div ref="article"><LessonDeep :deep="deep" :lesson="slug" :level="level" /></div></section>

    <section v-else class="band">
      <div class="layout">
        <div ref="article" class="stack main">
          <div class="simple">
            <h2><SectionIcon name="simple" />Hiểu nhanh bằng ví dụ đời thường</h2>
            <p>{{ lesson.simple }}</p>
          </div>
          <LessonSection v-if="demos[slug]" icon="play" title="Xem nó chạy" :lesson="slug" :passage="lesson.steps.join('\n')"><StepDemo :lesson="slug" /></LessonSection>
          <LessonSection icon="work" title="Nó làm gì" :lesson="slug" :passage="lesson.does"><p><RichText :parts="rich.does" :lesson="slug" /></p></LessonSection>
          <LessonSection icon="role" title="Vai trò trong hệ thống" :lesson="slug" :passage="lesson.role"><p><RichText :parts="rich.role" :lesson="slug" /></p></LessonSection>
          <LessonSection icon="steps" title="Diễn ra từng bước" :lesson="slug" :passage="lesson.steps.join('\n')">
            <ol class="steps"><li v-for="(step, i) in rich.steps" :key="i"><span><RichText :parts="step" :lesson="slug" /></span></li></ol>
          </LessonSection>
          <LessonSection v-if="lesson.code" icon="code" title="Ví dụ, giải thích từng dòng" :lesson="slug" :passage="lesson.code.text">
            <CodeBlock :code="lesson.code" :lesson="slug" />
          </LessonSection>
          <LessonSection v-if="rich.parts.length" icon="deep" title="Cần nắm thêm" :lesson="slug" :passage="rich.parts.map((p) => `${p.title}: ${p.text}`).join('\n')">
            <div class="parts">
              <section v-for="p in rich.parts" :key="p.title">
                <h3>{{ p.title }}</h3>
                <p><RichText :parts="p.rich" :lesson="slug" /></p>
                <pre v-if="p.code" tabindex="0" role="region" :aria-label="`Ví dụ ${p.title}`"><code>{{ p.code.text }}</code></pre>
              </section>
            </div>
          </LessonSection>
          <LessonSection icon="say" title="Nói với người trong ngành" :lesson="slug" :passage="`${lesson.say.vi}\n${lesson.say.en}`">
            <div class="say-it">
              <blockquote><RichText :parts="rich.say" :lesson="slug" /></blockquote>
              <blockquote lang="en">{{ lesson.say.en }}</blockquote>
            </div>
          </LessonSection>
          <LessonSection class="model" icon="care" title="Dễ nhầm và khi nào không nên dùng" :lesson="slug" :passage="lesson.caution"><p><RichText :parts="rich.caution" :lesson="slug" /></p></LessonSection>
          <LessonSection icon="make" title="Tự làm thử" :lesson="slug" :passage="`Bài tập: ${lesson.exercise}`"><p><RichText :parts="rich.exercise" :lesson="slug" /></p></LessonSection>
        </div>
        <aside>
          <h2><SectionIcon name="words" />Thuật ngữ</h2>
          <dl>
            <div v-for="t in lesson.terms" :key="t.term" :class="{ sought: t.term === $route.query.tu }"><dt><RichText :parts="[{ text: t.term, entry: { term: t.term, what: t.meaning, example: t.example, does: t.does, role: t.role, en: t.en, lesson } }]" :lesson="slug" /><small v-if="t.en"> ({{ t.en }})</small></dt><dd>{{ t.meaning }}</dd></div>
          </dl>
          <p class="mut tip">Chữ có gạch chấm bên dưới thì bấm được để xem giải thích. Hoặc bôi đen bất kỳ đoạn nào để hỏi.</p>
        </aside>
      </div>
    </section>

    <section v-if="!deep && (lesson.tasks || lesson.drills)" class="band practice">
      <CodePractice v-if="lesson.tasks" :lesson="lesson" />
      <GitPractice v-if="lesson.drills" :lesson="lesson" />
    </section>

    <section class="band soft"><div class="stack">
      <LessonQuiz :key="level" :lesson="lesson" :level="level" class="quiz" @passed="passed" />
      <div v-if="fresh && line" class="won" role="status">
        <StationStamp :slug="slug" :line="line.key" :name="line.stations[at]!.lesson.short" done fresh />
        <div class="stack">
          <h2>{{ deep ? `Bạn đã xong mức ${levels[level].label} của bài này` : !auth.user ? 'Bạn vừa qua ga này' : near.every((l) => l.completed) ? (stage < 0 ? `Đã thông tuyến ${line.name}` : `Đã xong chặng ${stage + 1}`) : 'Đã đóng tem ga này' }}</h2>
          <p v-if="auth.user && deep">Đã qua {{ collected }} trên {{ groups.flatMap((g) => g.lessons).length }} ga ở mức này.</p>
          <p v-else-if="auth.user">Sổ tem của bạn có {{ collected }} trên {{ groups.flatMap((g) => g.lessons).length }} con. <RouterLink to="/tien-bo?xem=tem">Xem sổ tem</RouterLink></p>
          <p v-else>Đăng nhập rồi làm lại câu kiểm tra để lưu tiến độ.</p>
          <p class="row">
            <RouterLink v-if="next" :to="lessonLink(next.slug, level)" class="btn go">Đi tiếp tới {{ next.title }}</RouterLink>
            <RouterLink v-else to="/" class="btn go">{{ stage < 0 ? 'Chọn tuyến khác' : 'Đã tới cuối lộ trình, về bản đồ' }}</RouterLink>
          </p>
        </div>
      </div>
    </div></section>

    <section class="band">
      <div class="stack">
        <div v-if="after && lesson.levels[after]" class="deeper">
          <div>
            <h2>Muốn hiểu sâu hơn?</h2>
            <p>{{ lesson.levels[after]!.goal }}</p>
          </div>
          <RouterLink :to="lessonLink(slug, after)" class="btn go">Học sâu hơn, mức {{ levels[after].label }}</RouterLink>
        </div>
        <h2>Tiếp theo</h2>
        <p class="row">
          <RouterLink :to="{ name: 'practice', query: { mang: lesson.track, cap: levels[level].interview } }" class="btn go">Luyện phỏng vấn phần này</RouterLink>
          <RouterLink v-if="next" :to="lessonLink(next.slug, level)" class="btn">Ga tiếp theo: {{ next.title }}</RouterLink>
          <RouterLink v-else to="/" class="btn">{{ stage < 0 ? 'Hết tuyến' : 'Hết lộ trình' }}, về bản đồ</RouterLink>
        </p>
        <h3>Bài liên quan</h3>
        <p class="row">
          <RouterLink v-for="r in lesson.related.filter((x) => x.slug !== next?.slug)" :key="r.slug" :to="lessonLink(r.slug, level)" class="btn">{{ r.title }}</RouterLink>
        </p>
      </div>
    </section>
    <button v-if="picked" type="button" class="go pick" :style="{ left: `${picked.left}px`, top: `${picked.top}px` }" @mousedown.prevent @click="askSelected">Giải thích chỗ này</button>
  </template>
</template>

<style scoped>
.practice { border-top: 1px solid var(--line); }
.lead { font-size: 19px; max-width: 65ch; }
.layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 36px clamp(28px, 5vw, 72px); }
.main { gap: 28px; align-content: start; }
.main p { max-width: 70ch; }
h2 { font-size: 22px; margin-bottom: 10px; display: flex; align-items: center; gap: 12px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 300px); gap: 20px clamp(24px, 5vw, 64px); align-items: center; }
.head { padding-bottom: 20px; }
.won { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 28px; align-items: center; background: var(--tint); border-radius: 20px; padding: 22px 28px; animation: up 0.4s ease-out; }
@keyframes up { from { transform: translateY(24px); opacity: 0; } }
.levels { display: flex; flex-wrap: wrap; gap: 8px; }
.levels a { display: flex; align-items: center; min-height: 44px; padding: 8px 18px; border-radius: 23px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); text-decoration: none; font-weight: 500; }
.levels a:hover { border-color: currentColor; }
.levels .on { background: var(--fill); border-color: var(--fill); color: light-dark(#fff, #06231f); font-weight: 600; }
.deeper { display: flex; flex-wrap: wrap; gap: 14px 32px; align-items: center; justify-content: space-between; background: var(--tint); border-radius: 18px; padding: 20px 24px; margin-bottom: 12px; }
.deeper > div { flex: 1 1 320px; }
.deeper p { max-width: 62ch; }
aside { position: sticky; top: 24px; align-self: start; }
.before { gap: 6px 14px; font-weight: 500; }
.before a { text-underline-offset: 4px; }
.simple { background: var(--tint); border-radius: 18px; padding: 20px 24px 22px; font-size: 18px; }
.parts { display: grid; gap: 22px; }
.parts section { display: grid; gap: 8px; }
.parts p { white-space: pre-line; }
.parts h3 { font-size: 18px; }
.parts pre { margin: 4px 0 0; padding: 14px 18px; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; }
.steps { list-style: none; margin: 0; padding: 0; counter-reset: s; }
.steps li { position: relative; margin: 0; padding: 4px 0 18px 48px; counter-increment: s; min-height: 48px; max-width: 74ch; }
.steps li::before { content: counter(s); position: absolute; left: 0; top: 0; z-index: 1; width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; border: 4px solid var(--fill); background: var(--bg); font-weight: 700; box-sizing: border-box; }
.steps li:not(:last-child)::after { content: ''; position: absolute; left: 14px; top: 30px; bottom: -2px; width: 6px; background: var(--fill); }
.steps li:last-child { padding-bottom: 0; }
.say-it { display: grid; gap: 12px; }
blockquote { margin: 0; padding: 14px 18px; border-radius: 16px 16px 16px 4px; background: var(--soft); max-width: 70ch; }
blockquote[lang] { background: none; border: 1px solid var(--line); }
.tip { font-size: 15px; margin-top: 18px; }
.pick { position: absolute; z-index: 6; box-shadow: 0 6px 20px #0f211d4d; }
/* Điện thoại đã có menu riêng ngay trên chỗ bôi đen, nên nút của mình nằm ở đáy. */
@media (hover: none), (max-width: 640px) { .pick { position: fixed; left: 50% !important; top: auto !important; bottom: calc(var(--tab) + 14px); transform: translateX(-50%); white-space: nowrap; } }
.rail { width: 100%; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); margin-top: 26px; }
.rail a { position: relative; padding: 32px 8px 6px 0; text-decoration: none; font-size: 15px; font-weight: 500; line-height: 1.25; }
.rail a:hover { text-decoration: underline; }
.rail a::before { content: ''; position: absolute; left: 0; right: 0; top: 8px; height: 7px; background: var(--track); }
.rail a:last-child::before { right: auto; width: 12px; }
.rail i { position: absolute; left: 0; top: 0; width: 23px; height: 23px; border-radius: 50%; border: 4px solid var(--fill); background: var(--bg); }
.rail .done i { background: var(--fill); }
.rail .router-link-exact-active { font-weight: 700; }
.rail .router-link-exact-active i { background: radial-gradient(var(--fill) 4px, var(--bg) 5px); outline: 3px solid var(--track); }
dl { margin: 0; }
dl div { border-top: 1px solid var(--line); }
.sought { background: var(--tint); border-radius: 12px; padding: 2px 14px; margin-inline: -14px; border-color: transparent; }
dt { font-weight: 600; padding-top: 10px; }
dt small { font-size: 15px; font-weight: 500; }
dd { margin: 2px 0 12px; color: var(--mut); }
.soft { background: var(--soft); }
.quiz :deep(label) { background: var(--bg); }
@media (max-width: 760px) { .intro { grid-template-columns: minmax(0, 1fr); } .intro > .art { aspect-ratio: 2; order: -1; } .won { grid-template-columns: 110px minmax(0, 1fr); padding: 18px; gap: 16px; } .layout { grid-template-columns: minmax(0, 1fr); } aside { position: static; } .rail { display: none; } }
</style>
