<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AnswerFeedback from './AnswerFeedback.vue'
import InterviewerScene from './InterviewerScene.vue'
import PointList from './PointList.vue'
import RichText from './RichText.vue'
import RideTrack from './RideTrack.vue'
import StationArt from './StationArt.vue'
import SharePanel from './SharePanel.vue'
import { clock, dateTime, score } from '@/format'
import { lessonLink, levelOfInterview } from '@/levels'
import { platform } from '@/platform'
import { glossary, guessLesson, loadGlossary } from '@/glossary'
import type { InterviewSession } from '@/types'

const props = defineProps<{ session: InterviewSession; shared?: boolean; busy?: boolean; error?: string }>()
defineEmits<{ retrySummary: [] }>()
const weakest = computed(() => [...(props.session.questions ?? [])].sort((a, b) => (a.answer?.score ?? 0) - (b.answer?.score ?? 0))[0])
const verdict = computed(() => ((weakest.value?.answer?.score ?? 0) >= 8 ? 'Các câu đều vững.' : `Ôn lại phần ${weakest.value?.topic} trước.`))
onMounted(loadGlossary)
/** Các bài gỡ được nhiều điểm yếu nhất của buổi này, mỗi bài một lần. */
const lessons = computed(() => {
  const slugs = (props.session.questions ?? []).filter((q) => (q.answer?.score ?? 0) < 6).map((q) => q.lesson ?? guessLesson(glossary.value, `${q.topic} ${q.content}`))
  return [...new Set(slugs)].flatMap((slug) => (slug && glossary.value?.lessons.has(slug) ? { slug, title: glossary.value.lessons.get(slug)! } : [])).slice(0, 4)
})
</script>

<template>
  <section class="band wash">
    <div class="hero-row">
    <div class="stack">
      <p class="say">
        {{ session.title }}, cấp {{ session.level_label }}, {{ session.question_count }} câu{{ session.language === 'en' ? ', bằng tiếng Anh' : '' }}<template v-if="session.completed_at">, {{ dateTime(session.completed_at) }}</template>
      </p>
      <h1 class="hero">{{ score(session.average_score) }} trên 10. {{ shared ? '' : verdict }}</h1>
      <RideTrack :stops="(session.questions ?? []).map((q) => ({ label: q.topic, score: q.answer?.score ?? null }))" :at="-1" />
      <p class="row">
        <RouterLink to="/luyen" class="btn go">{{ shared ? 'Tự luyện một buổi' : 'Luyện tiếp' }}</RouterLink>
        <RouterLink v-if="!shared" to="/tien-bo" class="btn ghost">Xem tiến bộ</RouterLink>
      </p>
    </div>
    <div class="face"><InterviewerScene :mood="(session.average_score ?? 0) >= 7 ? 'happy' : 'ask'" /></div>
    </div>
  </section>

  <section v-if="session.summary_status" class="band soft">
    <p v-if="session.summary_status === 'pending'" role="status">AI đang viết nhận xét cho cả buổi…</p>
    <div v-else-if="session.summary_status === 'failed'" class="stack">
      <p>Chưa viết được nhận xét cho cả buổi. Điểm và nhận xét từng câu vẫn đầy đủ bên dưới.</p>
      <p v-if="!shared"><button type="button" :disabled="busy" @click="$emit('retrySummary')">Viết lại nhận xét</button></p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </div>
    <div v-else-if="session.summary" class="stack">
      <h2>Nhận xét cả buổi</h2>
      <p class="overview pre"><RichText :text="session.summary.overview" /></p>
      <div class="cols">
        <div v-if="session.summary.priorities.length">
          <h3>Việc nên làm tiếp</h3>
          <ol><li v-for="(p, i) in session.summary.priorities" :key="i"><strong v-if="p.topic">{{ p.topic }}: </strong><RichText :text="p.action" /></li></ol>
        </div>
        <PointList title="Điểm mạnh" :items="session.summary.strengths" />
      </div>
    </div>
  </section>

  <section v-if="lessons.length && !shared" class="band learn">
    <div class="stack">
      <h2>Học lại những bài này trước buổi sau</h2>
      <div class="cards">
        <RouterLink v-for="l in lessons" :key="l.slug" :to="lessonLink(l.slug, levelOfInterview(session.level))"><StationArt mini :slug="l.slug" line="sys" /><strong>{{ l.title }}</strong></RouterLink>
      </div>
    </div>
  </section>

  <section class="band">
    <div>
      <h2 class="list">Từng câu</h2>
      <details v-for="q in session.questions" :key="q.id">
        <summary>
          <span class="big" :class="{ error: (q.answer?.score ?? 0) < 6 }">{{ score(q.answer?.score ?? null) }}</span>
          <span>{{ q.content }}<br /><span class="mut">{{ q.topic }}, {{ clock(q.answer?.duration_seconds ?? 0) }}</span></span>
          <span class="more" aria-hidden="true" />
        </summary>
        <div class="stack body">
          <AnswerFeedback :level="session.level" v-if="q.answer" :question="q" readonly />
        </div>
      </details>
    </div>
    <SharePanel v-if="!shared && platform.sharing" :session="session" class="share" />
  </section>
</template>

<style scoped>
.hero-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 380px); gap: 24px clamp(24px, 4vw, 56px); align-items: center; }
.face { height: 220px; border-radius: 20px; overflow: hidden; display: flex; justify-content: flex-end; }
@media (max-width: 860px) { .hero-row { grid-template-columns: minmax(0, 1fr); } .face { display: none; } }
.learn { padding-bottom: 0; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 14px; }
.cards a { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 14px; align-items: center; padding: 12px 16px; border-radius: 16px; background: var(--tint); color: var(--ink); text-decoration: none; }
.cards a:hover strong { text-decoration: underline; }
.cards .art { aspect-ratio: 1; }
.soft { background: var(--soft); }
.overview { font-size: 19px; max-width: 70ch; }
ol { margin: 8px 0 0; padding-left: 20px; }
.list { margin-bottom: 16px; }
.share { margin-top: 44px; }
details { border-top: 1px solid var(--line); padding: 14px 0; }
summary { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 14px; align-items: baseline; min-height: 44px; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary:hover { text-decoration: underline; }
.more::before { content: 'Xem nhận xét'; font-weight: 600; }
details[open] .more::before { content: 'Thu gọn'; }
@media (max-width: 640px) { .more::before { content: 'Xem'; } }
summary .big { font-size: 26px; }
.body { padding: 18px 0 24px; }
</style>
