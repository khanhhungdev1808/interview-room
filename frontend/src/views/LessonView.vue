<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import LessonQuiz from '@/components/LessonQuiz.vue'
import LineScene from '@/components/LineScene.vue'
import SectionIcon from '@/components/SectionIcon.vue'
import StationArt from '@/components/StationArt.vue'
import StationStamp from '@/components/StationStamp.vue'
import { useAction } from '@/composables/useAction'
import { priorities } from '@/priorities'
import { useAuth } from '@/stores/auth'
import { buildLines } from '@/metro'
import type { Lesson, LessonGroup } from '@/types'

const props = defineProps<{ slug: string }>()
const auth = useAuth()
const { error, act } = useAction()
const lesson = ref<Lesson | null>(null)

const groups = ref<LessonGroup[]>([])
/** Tuyến của bài này, để biết đang ở ga thứ mấy và đi tiếp ga nào. */
const line = computed(() => buildLines(groups.value).find((l) => l.stations.some((s) => s.lesson.slug === props.slug)))
const at = computed(() => line.value?.stations.findIndex((s) => s.lesson.slug === props.slug) ?? -1)
const next = computed(() => line.value?.stations[at.value + 1]?.lesson)

const load = () =>
  act(async () => {
    lesson.value = await api.lesson(props.slug)
    document.title = `${lesson.value.title} | Phòng phỏng vấn thử`
  })
onMounted(() => {
  load()
  // Thiếu danh sách này thì chỉ mất phần dẫn đường, bài học vẫn đọc được.
  api.lessons().then((g) => (groups.value = g), () => {})
})

const fresh = ref(false)
const collected = computed(() => groups.value.flatMap((g) => g.lessons).filter((l) => l.completed).length)

function passed() {
  fresh.value = true
  const mine = groups.value.flatMap((g) => g.lessons).find((l) => l.slug === props.slug)
  if (auth.user && mine) mine.completed = true
  if (auth.user && lesson.value) lesson.value.completed = true
}
</script>

<template>
  <section v-if="!lesson" class="band deep">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở bài…' }}</h1>
      <p v-if="error"><RouterLink to="/" class="btn go">Về bản đồ</RouterLink></p>
    </div>
  </section>

  <template v-else>
    <section class="band deep head">
      <div class="intro">
      <div class="stack">
        <p class="say"><RouterLink to="/">Bản đồ</RouterLink>, <template v-if="line">tuyến {{ line.name }}, ga {{ at + 1 }} trên {{ line.stations.length }}, </template>{{ lesson.completed ? 'đã xong' : priorities[lesson.priority].toLowerCase() }}</p>
        <h1 class="hero">{{ lesson.title }}</h1>
        <p class="lead">{{ lesson.what }}</p>
      </div>
        <StationArt v-if="line" :slug="slug" :line="line.key" live />
      </div>
      <nav v-if="line" class="rail" :aria-label="`Các ga trên tuyến ${line.name}`" :style="{ '--n': line.stations.length }">
        <RouterLink v-for="s in line.stations" :key="s.lesson.slug" :to="`/hoc/${s.lesson.slug}`" :class="{ done: s.lesson.completed }"><i />{{ s.lesson.short }}</RouterLink>
      </nav>
    </section>

    <LineScene v-if="line" :line="line.key" />

    <section class="band">
      <div class="layout">
        <div class="stack main">
          <div><h2><SectionIcon name="work" />Nó làm gì</h2><p>{{ lesson.does }}</p></div>
          <div><h2><SectionIcon name="role" />Vai trò trong hệ thống</h2><p>{{ lesson.role }}</p></div>
          <div v-if="lesson.code">
            <h2><SectionIcon name="code" />Ví dụ</h2>
            <!-- tabindex để người dùng bàn phím cuộn ngang được -->
            <pre tabindex="0" role="region" :aria-label="`Ví dụ ${lesson.code.language}`"><code>{{ lesson.code.text }}</code></pre>
          </div>
          <div class="model"><h2><SectionIcon name="care" />Dễ nhầm và khi nào không nên dùng</h2><p>{{ lesson.caution }}</p></div>
          <div><h2><SectionIcon name="make" />Tự làm thử</h2><p>{{ lesson.exercise }}</p></div>
        </div>
        <aside>
          <h2><SectionIcon name="words" />Thuật ngữ</h2>
          <dl>
            <template v-for="t in lesson.terms" :key="t.term"><dt>{{ t.term }}</dt><dd>{{ t.meaning }}</dd></template>
          </dl>
        </aside>
      </div>
    </section>

    <section class="band soft"><div class="stack">
      <LessonQuiz :lesson="lesson" class="quiz" @passed="passed" />
      <div v-if="fresh && line" class="won" role="status">
        <StationStamp :slug="slug" :line="line.key" :name="line.stations[at]!.lesson.short" done fresh />
        <div class="stack">
          <h2>{{ !auth.user ? 'Bạn vừa qua ga này' : line.stations.every((s) => s.lesson.completed) ? `Đã thông tuyến ${line.name}` : 'Đã đóng tem ga này' }}</h2>
          <p v-if="auth.user">Sổ tem của bạn có {{ collected }} trên {{ groups.flatMap((g) => g.lessons).length }} con. <RouterLink to="/tien-bo?xem=tem">Xem sổ tem</RouterLink></p>
          <p v-else>Đăng nhập rồi làm lại câu kiểm tra để giữ con tem này.</p>
          <p class="row">
            <RouterLink v-if="next" :to="`/hoc/${next.slug}`" class="btn go">Đi tiếp tới {{ next.title }}</RouterLink>
            <RouterLink v-else to="/" class="btn go">Chọn tuyến khác</RouterLink>
          </p>
        </div>
      </div>
    </div></section>

    <section class="band">
      <div class="stack">
        <h2>Tiếp theo</h2>
        <p class="row">
          <RouterLink :to="{ name: 'practice', query: { mang: lesson.track } }" class="btn go">Luyện phỏng vấn phần này</RouterLink>
          <RouterLink v-if="next" :to="`/hoc/${next.slug}`" class="btn">Ga tiếp theo: {{ next.title }}</RouterLink>
          <RouterLink v-else to="/" class="btn">Hết tuyến, về bản đồ</RouterLink>
        </p>
        <h3>Bài liên quan</h3>
        <p class="row">
          <RouterLink v-for="r in lesson.related.filter((x) => x.slug !== next?.slug)" :key="r.slug" :to="`/hoc/${r.slug}`" class="btn">{{ r.title }}</RouterLink>
        </p>
      </div>
    </section>
  </template>
</template>

<style scoped>
.lead { font-size: 19px; max-width: 65ch; }
.layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 36px clamp(28px, 5vw, 72px); }
.main { gap: 28px; align-content: start; }
.main p { max-width: 70ch; }
h2 { font-size: 22px; margin-bottom: 10px; display: flex; align-items: center; gap: 12px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 300px); gap: 20px clamp(24px, 5vw, 64px); align-items: center; }
.head { padding-bottom: 20px; }
.won { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 28px; align-items: center; background: var(--sun); color: var(--night); border-radius: 20px; padding: 22px 28px; animation: up 0.4s ease-out; }
.won .go { background: var(--night); border-color: var(--night); color: #fff; }
@keyframes up { from { transform: translateY(24px); opacity: 0; } }
pre { margin: 0; padding: 18px 20px; overflow-x: auto; border-radius: 16px; background: #06231d; color: #e9f3ef; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
aside { position: sticky; top: 24px; align-self: start; }
.rail { width: 100%; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); margin-top: 26px; }
.rail a { position: relative; padding: 32px 8px 6px 0; text-decoration: none; font-size: 15px; font-weight: 500; line-height: 1.25; }
.rail a:hover { text-decoration: underline; }
.rail a::before { content: ''; position: absolute; left: 0; right: 0; top: 8px; height: 7px; background: #ffffff4d; }
.rail a:last-child::before { right: auto; width: 12px; }
.rail i { position: absolute; left: 0; top: 0; width: 23px; height: 23px; border-radius: 50%; border: 4px solid #fff; background: var(--deep); }
.rail .done i { background: #fff; }
.rail .router-link-exact-active { font-weight: 700; }
.rail .router-link-exact-active i { background: var(--sun); }
dl { margin: 0; }
dt { font-weight: 600; border-top: 1px solid var(--line); padding-top: 10px; }
dd { margin: 2px 0 12px; color: var(--mut); }
.soft { background: var(--soft); }
.quiz :deep(label) { background: var(--bg); }
@media (max-width: 760px) { .intro { grid-template-columns: minmax(0, 1fr); } .intro > :deep(svg) { aspect-ratio: 2; order: -1; } .won { grid-template-columns: 110px minmax(0, 1fr); padding: 18px; gap: 16px; } .layout { grid-template-columns: minmax(0, 1fr); } aside { position: static; } .rail { display: none; } }
</style>
