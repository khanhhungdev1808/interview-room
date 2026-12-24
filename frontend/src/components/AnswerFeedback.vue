<script setup lang="ts">
import { computed } from 'vue'
import PointList from './PointList.vue'
import { useDraft } from '@/composables/useDraft'
import { score } from '@/format'
import type { SessionQuestion } from '@/types'

const props = defineProps<{ question: SessionQuestion; busy?: boolean; readonly?: boolean }>()
const emit = defineEmits<{ followUp: [content: string] }>()

const answer = computed(() => props.question.answer!)
const feedback = computed(() => answer.value.feedback)
const followUp = computed(() => answer.value.follow_up)
const reply = useDraft(`draft:follow:${props.question.id}`, followUp.value?.answer ?? '')
</script>

<template>
  <div class="stack wide">
    <div class="top">
      <p class="big">{{ score(answer.score) }}<small>/10</small></p>
      <div>
        <h2>{{ answer.status === 'skipped' ? 'Bạn đã bỏ qua câu này.' : feedback?.verdict }}</h2>
        <p v-if="answer.graded_by === 'demo'" class="mut">Dữ liệu mẫu, không phải bài được AI chấm.</p>
        <p v-if="answer.graded_by === 'offline'" class="mut">Điểm ước lượng bằng từ khoá, không phải AI chấm. Hãy tự đối chiếu với các ý bên dưới.</p>
      </div>
    </div>
    <div class="cols">
      <PointList title="Chỗ sai cần sửa" :items="feedback?.wrong" />
      <PointList title="Còn thiếu" :items="feedback?.missing" />
      <PointList title="Đã nói đúng" :items="feedback?.good" />
      <PointList v-if="answer.status === 'skipped'" title="Ý cần có" :items="question.key_points" />
    </div>
    <PointList title="Cách diễn đạt tiếng Anh" :items="feedback?.english" />
    <div v-if="feedback?.model_answer" class="stack">
      <h3>Có thể trả lời như sau</h3>
      <p class="model pre">{{ feedback.model_answer }}</p>
    </div>

    <div v-if="followUp && (!readonly || followUp.comment)" class="stack follow">
      <h3>Hỏi thêm: {{ followUp.question }}</h3>
      <template v-if="followUp.status === 'done'">
        <p class="mut pre">{{ followUp.answer }}</p>
        <p class="model pre">{{ followUp.comment }}</p>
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
</template>

<style scoped>
.wide { gap: 24px; }
.top { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 12px 36px; align-items: center; }
.top .big { font-size: 72px; line-height: 1; }
small { font-size: 20px; color: var(--mut); }
.follow { border-top: 1px solid var(--line); padding-top: 22px; }
@media (max-width: 600px) { .top { grid-template-columns: minmax(0, 1fr); } }
</style>
