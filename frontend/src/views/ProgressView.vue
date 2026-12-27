<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import ActivityCalendar from '@/components/ActivityCalendar.vue'
import StampAlbum from '@/components/StampAlbum.vue'
import { useChoice } from '@/composables/useChoice'
import { useAction } from '@/composables/useAction'
import { atLevel, levelNames, levels } from '@/levels'
import { roadNames, stagesOf, toRoad } from '@/roads'
import { dateTime, day, score } from '@/format'
import type { InterviewSession, LessonGroup, Stats } from '@/types'

const router = useRouter()
const route = useRoute()
const album = ref<HTMLElement>()
const stats = ref<Stats | null>(null)
const sessions = ref<InterviewSession[]>([])
const groups = ref<LessonGroup[]>([])
const choice = useChoice()
const reached = computed(() =>
  levelNames.map((name) => {
    const list = atLevel(groups.value, name)
    const stages = stagesOf(list, choice)
    const all = (stages.length ? stages : list).flatMap((g) => g.lessons)
    return { ...levels[name], done: all.filter((l) => l.completed).length, total: all.length }
  }),
)
const road = computed(() => toRoad(choice.road))
const allTopics = ref(false)
const page = ref(1)
const lastPage = ref(1)
const confirming = ref<number | null>(null)
const { busy, error, act } = useAction()
const { level } = choice

const stateLabel = { preparing: 'Đang soạn câu hỏi', in_progress: 'Đang làm dở, bấm để làm tiếp', failed: 'Không soạn được câu hỏi', completed: '' }

async function load() {
  const [s, list] = await Promise.all([api.stats(), api.sessions(page.value)])
  stats.value = s
  sessions.value = list.data
  lastPage.value = list.meta.last_page
}
const go = (step: number) => act(() => ((page.value += step), load()))
const practice = (source: 'weak' | 'review') =>
  act(async () => {
    const s = await api.createSession({ source, level, question_count: 5 })
    await router.push({ name: 'session', params: { id: s.id } })
  })
const remove = (id: number) =>
  act(async () => {
    await api.deleteSession(id)
    confirming.value = null
    if (sessions.value.length === 1 && page.value > 1) page.value--
    await load()
  })
onMounted(async () => {
  // Không tải được sổ tem thì phần điểm số vẫn xem được.
  await Promise.all([act(load), api.lessons().then((g) => (groups.value = g), () => {})])
  if (route.query.xem !== 'tem') return
  await nextTick()
  album.value?.scrollIntoView()
})
</script>

<template>
  <section class="band wash">
    <div class="top" :class="{ wide: stats?.recent.length }">
      <h1 class="hero">
        <template v-if="!stats">{{ error || 'Đang tải…' }}</template>
        <template v-else-if="stats.recent_average === null">Chưa có buổi nào hoàn thành</template>
        <template v-else>{{ score(stats.recent_average) }} điểm trung bình {{ Math.min(5, stats.sessions_count) }} buổi gần nhất</template>
      </h1>
      <div v-if="stats?.recent.length" class="chart" role="group" aria-label="Điểm các buổi gần nhất">
        <RouterLink v-for="s in stats.recent" :key="s.id" :to="`/phong/${s.id}`" :aria-label="`Buổi ${day(s.completed_at)}, ${score(s.score)} điểm`">
          {{ score(s.score) }}<i :style="{ height: `${s.score * 7.5 + 1}%` }" />{{ day(s.completed_at) }}
        </RouterLink>
      </div>
      <p class="row">
        <button v-if="stats?.due_count" class="go" :disabled="busy" @click="practice('review')">Ôn {{ Math.min(5, stats.due_count) }} câu đến hạn</button>
        <button v-if="stats?.weak_count" :class="stats.due_count ? 'ghost' : 'go'" :disabled="busy" @click="practice('weak')">Luyện lại {{ Math.min(5, stats.weak_count) }} câu dưới 6 điểm</button>
        <RouterLink v-if="stats && !stats.weak_count && !stats.due_count" to="/luyen" class="btn go">Bắt đầu một buổi</RouterLink>
        <button v-if="error" class="ghost" @click="act(load)">Tải lại</button>
      </p>
    </div>
  </section>

  <section v-if="stats" class="band">
    <div class="two">
      <div class="stack">
        <h2>{{ stats.activity.streak ? `${stats.activity.streak} ngày luyện liên tiếp` : 'Lịch luyện tập' }}</h2>
        <ActivityCalendar :days="stats.activity.days" />
        <h2 class="next">Chủ đề từ yếu đến mạnh</h2>
        <p v-if="!stats.topics.length" class="mut">Cần ít nhất một buổi hoàn thành để so sánh.</p>
        <div v-for="t in allTopics ? stats.topics : stats.topics.slice(0, 8)" :key="t.topic" class="bar" :class="{ weak: t.average < 6 }">
          <span>{{ t.topic }} <span class="mut">({{ t.total }} câu)</span></span><strong>{{ score(t.average) }}</strong>
          <i><b :style="{ width: `${t.average * 10}%` }" /></i>
        </div>
        <p v-if="stats.topics.length > 8"><button @click="allTopics = !allTopics">{{ allTopics ? 'Chỉ xem 8 chủ đề yếu nhất' : `Xem cả ${stats.topics.length} chủ đề` }}</button></p>
      </div>
      <div>
        <h2>Các buổi của bạn</h2>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="!sessions.length" class="mut">Danh sách buổi luyện sẽ nằm ở đây.</p>
        <div v-for="s in sessions" :key="s.id" class="session">
          <RouterLink :to="`/phong/${s.id}`">
            <span class="big" :class="{ error: s.status === 'completed' && (s.average_score ?? 0) < 6 }">{{ s.status === 'completed' ? score(s.average_score) : '…' }}</span>
            <span><strong>{{ s.title }}, {{ s.level_label }}</strong><br />
            <span class="mut">{{ stateLabel[s.status] && `${stateLabel[s.status]}, ` }}{{ dateTime(s.created_at) }}</span></span>
          </RouterLink>
          <div v-if="confirming === s.id" class="row">
            <button class="go" :disabled="busy" @click="remove(s.id)">Xoá hẳn</button><button @click="confirming = null">Giữ lại</button>
          </div>
          <button v-else class="quiet" :aria-label="`Xoá buổi ${s.title}`" @click="confirming = s.id">Xoá</button>
        </div>
        <p v-if="lastPage > 1" class="row pager">
          <button :disabled="busy || page <= 1" @click="go(-1)">Mới hơn</button>
          <span>Trang {{ page }} trên {{ lastPage }}</span>
          <button :disabled="busy || page >= lastPage" @click="go(1)">Cũ hơn</button>
        </p>
      </div>
    </div>
  </section>

  <section v-if="stats && groups.length" ref="album" class="band soft">
    <div class="levels">
      <h2>Đã học tới đâu<template v-if="road !== 'all'">, lộ trình {{ roadNames[road] }}</template></h2>
      <p v-for="l in reached" :key="l.label" class="bar"><span>{{ l.label }} <span class="mut">{{ l.aim }}</span></span><strong>{{ l.done }}/{{ l.total }}</strong><i><b :style="{ width: `${(l.done / l.total) * 100}%` }" /></i></p>
    </div>
    <StampAlbum :groups="groups" />
  </section>
</template>

<style scoped>
.soft { background: var(--soft); }
.top { display: grid; gap: 22px clamp(28px, 5vw, 72px); align-content: center; }
@media (min-width: 900px) { .top.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); } .wide .chart { grid-column: 2; grid-row: 1 / span 2; } .wide h1 { align-self: end; } .wide .row { align-self: start; } }
.chart { display: flex; align-items: flex-end; gap: 8px; height: 220px; }
.chart a { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; text-align: center; text-decoration: none; font-size: 14px; }
.chart i { display: block; background: light-dark(#9fd3cb, #2b6d66); border-radius: 6px 6px 0 0; }
.chart a:last-child i { background: var(--fill); }
.two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 36px clamp(28px, 5vw, 64px); align-items: start; }
.bar { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; }
.bar i { grid-column: 1 / -1; height: 10px; border-radius: 5px; background: var(--line); overflow: hidden; }
.bar b { display: block; height: 100%; background: var(--fill); }
.bar.weak b { background: var(--coral); }
.session { display: flex; flex-wrap: wrap; gap: 4px 10px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); padding: 10px 0; }
.session a { text-decoration: none; flex: 1 1 200px; display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 12px; align-items: center; }
.session .big { font-size: 26px; }
.session a:hover strong { text-decoration: underline; }
.next { margin-top: 24px; }
.levels { display: grid; gap: 16px; max-width: 720px; margin-bottom: 40px; }
.pager { margin-top: 16px; }
</style>
