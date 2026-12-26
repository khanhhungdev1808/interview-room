<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LessonSection from './LessonSection.vue'
import RichText from './RichText.vue'
import SectionIcon from './SectionIcon.vue'
import { glossary, split, type Entry } from '@/glossary'
import { askTutor } from '@/help'
import type { DeepLevel } from '@/levels'
import { useChecks } from '@/composables/useChecks'
import type { DeepLesson } from '@/types'

/** Phần nâng cao của một bài: kiến thức sâu, tình huống đi làm và câu hỏi phỏng vấn. */
const props = defineProps<{ deep: DeepLesson; lesson: string; level: DeepLevel }>()

/** Cắt một lượt để mỗi thuật ngữ chỉ gạch chân ở lần gặp đầu tiên. */
const rich = computed(() => {
  const seen = new Set<Entry>()
  const cut = (text: string) => split(glossary.value, text, props.lesson, seen)
  const { parts, case: job, questions, task } = props.deep
  return { parts: parts.map((p) => ({ ...p, rich: cut(p.text) })), situation: cut(job.situation), steps: job.steps.map(cut), answers: questions.map((q) => cut(q.answer)), task: cut(task.text), checks: task.checks.map(cut) }
})
/** Đáp án mẫu để khép lại, người học tự trả lời trước đã. */
const open = ref<number[]>([])
const tried = ref(false)
const checked = useChecks(() => `${props.lesson}.${props.level}`)
watch(() => props.deep, () => {
  open.value = []
  tried.value = false
})
</script>

<template>
  <div class="layout">
  <div class="deep">
    <LessonSection v-for="(p, i) in rich.parts" :key="p.title" :title="p.title" :lesson="lesson" :passage="`${p.text}\n${p.code?.text ?? ''}`">
      <p class="text"><RichText :parts="rich.parts[i]!.rich" :lesson="lesson" /></p>
      <pre v-if="p.code" tabindex="0" role="region" :aria-label="`Ví dụ ${p.title}`"><code>{{ p.code.text }}</code></pre>
    </LessonSection>

    <div class="job">
      <LessonSection icon="work" :title="`Tình huống: ${deep.case.title}`" :lesson="lesson" :passage="`${deep.case.title}\n${deep.case.situation}\n${deep.case.steps.join('\n')}`">
        <p><RichText :parts="rich.situation" :lesson="lesson" /></p>
        <template v-if="!tried">
          <p class="mut">Thử tự trả lời trước: bạn sẽ làm gì đầu tiên?</p>
          <p><button type="button" class="go" @click="tried = true">Mình đã nghĩ xong, xem cách xử lý</button></p>
        </template>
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

    <LessonSection icon="make" :title="`Tự làm: ${deep.task.title}`" :lesson="lesson" :passage="`${deep.task.title}\n${deep.task.text}\n${deep.task.checks.join('\n')}`">
      <p><RichText :parts="rich.task" :lesson="lesson" /></p>
      <fieldset class="checks">
        <legend>Xong khi</legend>
        <label v-for="(c, i) in rich.checks" :key="i"><input v-model="checked" type="checkbox" :value="i" /><span><RichText :parts="c" :lesson="lesson" /></span></label>
      </fieldset>
      <p v-if="checked.length === deep.task.checks.length" class="mut" role="status">Đạt đủ tiêu chí. Hãy kể lại cho một người khác nghe bạn đã làm thế nào.</p>
    </LessonSection>
  </div>
  <aside>
    <h2><SectionIcon name="words" />Từ mới ở phần này</h2>
    <dl><div v-for="t in deep.terms" :key="t.term"><dt>{{ t.term }}</dt><dd>{{ t.meaning }}</dd></div></dl>
  </aside>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 36px clamp(28px, 5vw, 72px); }
.deep { display: grid; gap: 34px; align-content: start; }
aside { position: sticky; top: 24px; align-self: start; }
aside h2 { display: flex; align-items: center; gap: 12px; }
dl { margin: 0; }
dl div { border-top: 1px solid var(--line); }
dt { font-weight: 600; padding-top: 10px; }
dd { margin: 2px 0 12px; color: var(--mut); }
@media (max-width: 760px) { .layout { grid-template-columns: minmax(0, 1fr); } aside { position: static; } }
.deep p { max-width: 72ch; }
.text { white-space: pre-line; }
pre { margin: 12px 0 0; padding: 14px 18px; overflow-x: auto; border-radius: 16px; background: #062825; color: #e9f3ef; font: 14px/1.7 ui-monospace, SFMono-Regular, Consolas, monospace; }
.job { background: var(--tint); border-radius: 18px; padding: 20px 24px 22px; }
.job p + p { margin-top: 14px; }
ol { margin: 14px 0 0; padding-left: 26px; display: grid; gap: 10px; max-width: 74ch; }
ol li { margin: 0; padding-left: 4px; }
ol li::marker { font-weight: 700; }
.checks { border: 0; margin: 14px 0 0; padding: 0; max-width: 74ch; }
.checks legend { font-weight: 600; padding: 0 0 4px; }
.checks label { display: flex; gap: 12px; align-items: flex-start; margin: 0; padding: 9px 0; font-weight: 400; border-top: 1px solid var(--line); cursor: pointer; }
.checks input { flex: none; width: 20px; height: 20px; min-height: 0; margin: 2px 0 0; padding: 0; accent-color: var(--deep); }
h2 { font-size: 22px; margin-bottom: 6px; }
h3 { font-size: 18px; }
.asked { border-top: 1px solid var(--line); margin-top: 16px; padding-top: 16px; display: grid; gap: 10px; }
.asked .quiet { text-decoration: underline; text-underline-offset: 4px; padding-inline: 0; }
@media (max-width: 640px) { .job { padding: 16px 16px 18px; } }
</style>
