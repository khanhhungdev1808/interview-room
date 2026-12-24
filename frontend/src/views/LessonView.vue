<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import LessonQuiz from '@/components/LessonQuiz.vue'
import { useAction } from '@/composables/useAction'
import { priorities } from '@/priorities'
import { useAuth } from '@/stores/auth'
import type { Lesson } from '@/types'

const props = defineProps<{ slug: string }>()
const auth = useAuth()
const { error, act } = useAction()
const lesson = ref<Lesson | null>(null)

const load = () =>
  act(async () => {
    lesson.value = await api.lesson(props.slug)
    document.title = `${lesson.value.title} | Phòng phỏng vấn thử`
  })
onMounted(load)

function passed() {
  if (auth.user && lesson.value) lesson.value.completed = true
}
</script>

<template>
  <section v-if="!lesson" class="band deep">
    <div class="stack">
      <h1 class="hero">{{ error || 'Đang mở bài…' }}</h1>
      <p v-if="error"><RouterLink to="/hoc" class="btn go">Về danh sách bài</RouterLink></p>
    </div>
  </section>

  <template v-else>
    <section class="band deep">
      <div class="stack">
        <p class="say"><RouterLink to="/hoc">Mọi bài học</RouterLink>, {{ lesson.completed ? 'đã xong' : priorities[lesson.priority].toLowerCase() }}</p>
        <h1 class="hero">{{ lesson.title }}</h1>
        <p class="lead">{{ lesson.what }}</p>
      </div>
    </section>

    <section class="band">
      <div class="layout">
        <div class="stack main">
          <div><h2>Nó làm gì</h2><p>{{ lesson.does }}</p></div>
          <div><h2>Vai trò trong hệ thống</h2><p>{{ lesson.role }}</p></div>
          <div v-if="lesson.code">
            <h2>Ví dụ</h2>
            <!-- tabindex để người dùng bàn phím cuộn ngang được -->
            <pre tabindex="0" role="region" :aria-label="`Ví dụ ${lesson.code.language}`"><code>{{ lesson.code.text }}</code></pre>
          </div>
          <div class="model"><h2>Dễ nhầm và khi nào không nên dùng</h2><p>{{ lesson.caution }}</p></div>
          <div><h2>Tự làm thử</h2><p>{{ lesson.exercise }}</p></div>
        </div>
        <aside>
          <h2>Thuật ngữ</h2>
          <dl>
            <template v-for="t in lesson.terms" :key="t.term"><dt>{{ t.term }}</dt><dd>{{ t.meaning }}</dd></template>
          </dl>
        </aside>
      </div>
    </section>

    <section class="band soft"><LessonQuiz :lesson="lesson" class="quiz" @passed="passed" /></section>

    <section class="band">
      <div class="stack">
        <h2>Tiếp theo</h2>
        <p class="row">
          <RouterLink :to="{ name: 'home', query: { mang: lesson.track } }" class="btn go">Luyện phỏng vấn phần này</RouterLink>
          <RouterLink v-for="r in lesson.related" :key="r.slug" :to="`/hoc/${r.slug}`" class="btn">{{ r.title }}</RouterLink>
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
h2 { font-size: 22px; margin-bottom: 10px; }
pre { margin: 0; padding: 18px 20px; overflow-x: auto; border-radius: 10px; background: #06231d; color: #e9f3ef; font: 14px/1.6 ui-monospace, SFMono-Regular, Consolas, monospace; }
dl { margin: 0; }
dt { font-weight: 600; border-top: 1px solid var(--line); padding-top: 10px; }
dd { margin: 2px 0 12px; color: var(--mut); }
.soft { background: var(--soft); }
.quiz { max-width: 760px; margin-inline: max(0px, calc((100% - 1160px) / 2)) auto; }
.quiz :deep(label) { background: var(--bg); }
@media (max-width: 760px) { .layout { grid-template-columns: minmax(0, 1fr); } }
</style>
