<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LessonSection from './LessonSection.vue'
import RichText from './RichText.vue'
import { glossary, split, type Entry } from '@/glossary'
import { askTutor } from '@/help'
import type { DeepLesson } from '@/types'

/** Phần nâng cao của một bài: kiến thức sâu, tình huống đi làm và câu hỏi phỏng vấn. */
const props = defineProps<{ deep: DeepLesson; lesson: string }>()

/** Cắt một lượt để mỗi thuật ngữ chỉ gạch chân ở lần gặp đầu tiên. */
const rich = computed(() => {
  const seen = new Set<Entry>()
  const cut = (text: string) => split(glossary.value, text, props.lesson, seen)
  const { parts, case: job, questions } = props.deep
  return { parts: parts.map((p) => ({ ...p, rich: cut(p.text) })), situation: cut(job.situation), steps: job.steps.map(cut), answers: questions.map((q) => cut(q.answer)) }
})
/** Đáp án mẫu để khép lại, người học tự trả lời trước đã. */
const open = ref<number[]>([])
const tried = ref(false)
watch(() => props.deep, () => {
  open.value = []
  tried.value = false
})
</script>

<template>
  <div class="deep">
    <LessonSection v-for="(p, i) in rich.parts" :key="p.title" :title="p.title" :lesson="lesson" :passage="`${p.text}\n${p.code?.text ?? ''}`">
      <p class="text"><RichText :parts="rich.parts[i]!.rich" :lesson="lesson" /></p>
      <pre v-if="p.code" tabindex="0" role="region" :aria-label="`Ví dụ ${p.title}`"><code>{{ p.code.text }}</code></pre>
    </LessonSection>

    <div class="job">
      <LessonSection icon="work" :title="`Tình huống: ${deep.case.title}`" :lesson="lesson" :passage="`${deep.case.title}\n${deep.case.situation}\n${deep.case.steps.join('\n')}`">
        <p><RichText :parts="rich.situation" :lesson="lesson" /></p>
        <p v-if="!tried"><button type="button" class="go" @click="tried = true">Mình đã nghĩ xong, xem cách xử lý</button> <span class="mut">Thử tự trả lời: bạn sẽ làm gì trước?</span></p>
        <ol v-else><li v-for="(step, i) in rich.steps" :key="i"><RichText :parts="step" :lesson="lesson" /></li></ol>
      </LessonSection>
    </div>

    <section>
      <h2>Người phỏng vấn sẽ hỏi</h2>
      <p class="mut">Nói thành lời câu trả lời của bạn trước, rồi mới mở đáp án mẫu để so.</p>
      <div v-for="(q, i) in deep.questions" :key="q.question" class="asked">
        <h3>{{ q.question }}</h3>
        <template v-if="open.includes(i)">
          <p><RichText :parts="rich.answers[i]!" :lesson="lesson" /></p>
          <p><button type="button" class="quiet" @click="askTutor({ lesson, passage: `${q.question}\n${q.answer}`, about: 'Câu hỏi phỏng vấn' })">Chưa hiểu?</button></p>
        </template>
        <p v-else><button type="button" @click="open.push(i)">Xem đáp án mẫu</button></p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.deep { display: grid; gap: 34px; max-width: 820px; }
.deep p { max-width: 72ch; }
.text { white-space: pre-line; }
pre { margin: 12px 0 0; padding: 14px 18px; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; }
.job { background: var(--tint); border-radius: 18px; padding: 20px 24px 22px; }
.job p + p { margin-top: 14px; }
ol { margin: 14px 0 0; padding-left: 26px; display: grid; gap: 10px; max-width: 74ch; }
ol li { margin: 0; padding-left: 4px; }
ol li::marker { font-weight: 700; }
h2 { font-size: 22px; margin-bottom: 6px; }
h3 { font-size: 18px; }
.asked { border-top: 1px solid var(--line); margin-top: 16px; padding-top: 16px; display: grid; gap: 10px; }
.asked .quiet { text-decoration: underline; text-underline-offset: 4px; padding-inline: 0; }
@media (max-width: 640px) { .job { padding: 16px 16px 18px; } }
</style>
