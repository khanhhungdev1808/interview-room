<script setup lang="ts">
import { computed } from 'vue'
import AnswerFeedback from './AnswerFeedback.vue'
import { score } from '@/format'
import type { InterviewSession } from '@/types'

const props = defineProps<{ session: InterviewSession }>()
const weakest = computed(() => [...props.session.questions!].sort((a, b) => a.answer!.score! - b.answer!.score!)[0]!)
</script>

<template>
  <section class="band deep">
    <div class="stack">
      <p class="say">{{ session.title }}, cấp {{ session.level_label }}, {{ session.question_count }} câu</p>
      <h1 class="hero">
        {{ score(session.average_score) }} trên 10.
        {{ weakest.answer!.score! >= 8 ? 'Các câu đều vững.' : `Ôn lại phần ${weakest.topic} trước.` }}
      </h1>
      <p class="row">
        <RouterLink to="/" class="btn go">Luyện tiếp</RouterLink>
        <RouterLink to="/tien-bo" class="btn ghost">Xem tiến bộ</RouterLink>
      </p>
    </div>
  </section>
  <section class="band">
    <div>
      <details v-for="q in session.questions" :key="q.id">
        <summary>
          <span class="big" :class="{ error: q.answer!.score! < 6 }">{{ score(q.answer!.score) }}</span>
          <span>{{ q.content }}</span>
        </summary>
        <div class="stack body">
          <p v-if="q.answer!.content" class="mut pre">{{ q.answer!.content }}</p>
          <AnswerFeedback :question="q" readonly />
        </div>
      </details>
    </div>
  </section>
</template>

<style scoped>
details { border-top: 1px solid var(--line); padding: 14px 0; }
summary { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 14px; align-items: baseline; min-height: 44px; cursor: pointer; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary .big { font-size: 26px; }
.body { padding: 12px 0 16px 66px; }
@media (max-width: 600px) { .body { padding-left: 0; } }
</style>
