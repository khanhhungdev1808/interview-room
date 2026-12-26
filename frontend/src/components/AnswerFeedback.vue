<script setup lang="ts">
import { computed } from 'vue'
import AnswerReview from './AnswerReview.vue'
import PointList from './PointList.vue'
import RichText from './RichText.vue'
import StationArt from './StationArt.vue'
import { glossary, guessLesson } from '@/glossary'
import { askTutor } from '@/help'
import { useDraft } from '@/composables/useDraft'
import { score } from '@/format'
import { lessonLink, levelOfInterview, levels } from '@/levels'
import type { Annotation, SessionQuestion } from '@/types'

const props = defineProps<{ question: SessionQuestion; level?: number; busy?: boolean; readonly?: boolean }>()
const emit = defineEmits<{ followUp: [content: string]; edit: [quote: string] }>()

const answer = computed(() => props.question.answer!)
const feedback = computed(() => answer.value.feedback)
const followUp = computed(() => answer.value.follow_up)
/** Đã nhận xét ngay trên từng dòng thì không lặp lại thành danh sách. */
const has = (kind: Annotation['kind']) => Boolean(feedback.value?.annotations?.some((a) => a.kind === kind))
/** Nộp lại thì điều muốn biết đầu tiên là có khá hơn không. */
const change = computed(() => {
  const before = answer.value.revisions?.[answer.value.revisions.length - 1]
  if (!before || answer.value.score === null) return ''
  const by = answer.value.score - before.score
  return by > 0 ? `Tăng ${score(by)} điểm so với bản trước` : by < 0 ? `Giảm ${score(-by)} điểm so với bản trước` : 'Bằng điểm bản trước'
})
/** Bài nên xem lại. Trả lời đã vững thì không cần gợi ý. */
const lesson = computed(() => props.question.lesson ?? guessLesson(glossary.value, `${props.question.topic} ${props.question.content}`))
const review = computed(() => ((answer.value.score ?? 0) < 8 && lesson.value ? { slug: lesson.value, title: glossary.value?.lessons.get(lesson.value) } : null))
const reply = useDraft(`draft:follow:${props.question.id}`, followUp.value?.answer ?? '')
</script>

<template>
  <div class="sheet">
    <div class="page">
      <div class="top">
        <p class="big">{{ score(answer.score) }}<small>/10</small></p>
        <h2><template v-if="answer.status === 'skipped'">Bạn đã bỏ qua câu này.</template><RichText v-else :text="feedback?.verdict" :lesson="lesson" /></h2>
      </div>
      <p v-if="change" class="change">{{ change }}</p>
      <p v-if="answer.graded_by === 'demo'" class="mut">Dữ liệu mẫu, không phải bài được AI chấm.</p>
      <p v-if="answer.graded_by === 'offline'" class="mut">Điểm ước lượng bằng từ khoá, không phải AI chấm. Hãy tự đối chiếu với các ý bên cạnh.</p>
      <AnswerReview v-if="answer.content" :answer="answer" :editable="!readonly" :lesson="lesson" @edit="emit('edit', $event)" />
      <div v-if="answer.revisions?.length">
        <h3>Các bản đã nộp</h3>
        <ol class="versions">
          <li v-for="r in answer.revisions" :key="r.attempt"><details><summary>Bản {{ r.attempt }}, {{ score(r.score) }} điểm</summary><p class="pre mut"><RichText :text="r.content" :lesson="lesson" /></p></details></li>
          <li><strong>Bản này, {{ score(answer.score) }} điểm</strong></li>
        </ol>
      </div>
    </div>

    <div class="page">
      <PointList v-if="!has('wrong')" title="Chỗ sai cần sửa" :items="feedback?.wrong" :lesson="lesson" />
      <PointList title="Còn thiếu" :items="feedback?.missing" :lesson="lesson" />
      <PointList v-if="!has('good')" title="Đã nói đúng" :items="feedback?.good" :lesson="lesson" />
      <PointList v-if="answer.status === 'skipped'" title="Ý cần có" :items="question.key_points" :lesson="lesson" />
      <PointList title="Cách diễn đạt tiếng Anh" :items="feedback?.english" />
      <div v-if="feedback?.model_answer" class="stack">
        <h3>Có thể nói thế này</h3>
        <p class="model pre"><RichText :text="feedback.model_answer" :lesson="lesson" /></p>
        <p><button type="button" @click="askTutor({ lesson, about: question.topic, passage: `Câu hỏi phỏng vấn: ${question.content}\nCâu trả lời mẫu: ${feedback.model_answer}` })">Mình chưa hiểu chỗ này</button></p>
      </div>
      <RouterLink v-if="review?.title" :to="lessonLink(review.slug, levelOfInterview(level))" class="learn">
        <StationArt mini :slug="review.slug" line="sys" />
        <span><strong>Nên xem lại bài {{ review.title }}</strong><br />{{ levelOfInterview(level) === 'basic' ? 'Giải thích từ đầu, có ví dụ đời thường.' : `Mở đúng phần ${levels[levelOfInterview(level)].label} của bài.` }}</span>
      </RouterLink>
      <div v-if="followUp && (!readonly || followUp.comment)" class="stack follow">
      <h3>Hỏi thêm: <RichText :text="followUp.question" :lesson="lesson" /></h3>
      <template v-if="followUp.status === 'done'">
        <p class="mut pre"><RichText :text="followUp.answer ?? ''" :lesson="lesson" /></p>
        <p class="model pre"><RichText :text="followUp.comment ?? ''" :lesson="lesson" /></p>
      </template>
      <p v-else-if="followUp.status === 'grading'" role="status">Đang nhận xét…</p>
      <form v-else class="stack" @submit.prevent="reply.trim() && emit('followUp', reply.trim())">
        <textarea v-model="reply" rows="4" maxlength="3000" aria-label="Trả lời câu hỏi thêm" />
        <div class="row">
          <button :disabled="busy || !reply.trim()">Gửi trả lời</button>
          <span v-if="followUp.status === 'failed'" class="error">Chưa nhận xét được, bạn gửi lại nhé.</span>
          <span v-else class="mut">Không tính vào điểm.</span>
        </div>
      </form>
    </div>
    </div>
  </div>
</template>

<style scoped>
.sheet { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 28px clamp(28px, 4vw, 60px); }
.page { display: grid; gap: 22px; align-content: start; }
.top { display: flex; flex-wrap: wrap; gap: 8px 22px; align-items: center; }
.top .big { font-size: 76px; line-height: 0.9; }
.top h2 { flex: 1 1 220px; font-size: 24px; }
.learn { display: grid; grid-template-columns: 58px minmax(0, 1fr); gap: 14px; align-items: center; padding: 14px 18px; border-radius: 16px; background: var(--tint); color: var(--ink); text-decoration: none; }
.learn:hover strong { text-decoration: underline; }
.learn .art { aspect-ratio: 1; }
.change { justify-self: start; background: var(--soft); border-radius: 16px; padding: 5px 14px; font-weight: 600; }
small { font-size: 20px; color: var(--mut); }
.versions { margin: 8px 0 0; padding: 0; list-style: none; border-left: 4px solid var(--fill); }
.versions li { position: relative; padding: 4px 0 4px 22px; margin: 0; }
.versions li::before { content: ''; position: absolute; left: -11px; top: 13px; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 4px solid var(--fill); background: var(--bg); }
.versions li:last-child::before { background: var(--fill); }
summary { cursor: pointer; min-height: 32px; }
.follow { border-top: 1px solid var(--line); padding-top: 22px; }
</style>
