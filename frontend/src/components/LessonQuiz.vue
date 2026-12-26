<script setup lang="ts">
import { computed, ref } from 'vue'
import { api } from '@/api'
import RichText from './RichText.vue'
import { askTutor } from '@/help'
import { useAction } from '@/composables/useAction'
import { levels, type LevelName } from '@/levels'
import type { Lesson, QuizResult } from '@/types'

const props = withDefaults(defineProps<{ lesson: Lesson; level?: LevelName }>(), { level: 'basic' })
const emit = defineEmits<{ passed: [] }>()
const { busy, error, act } = useAction()

const quiz = computed(() => (props.level === 'basic' ? props.lesson.quiz : (props.lesson.levels[props.level]?.quiz ?? [])))
const blank = () => quiz.value.map(() => -1)
const answers = ref(blank())
const result = ref<QuizResult | null>(null)
const ready = computed(() => answers.value.every((a) => a >= 0))

const submit = () =>
  act(async () => {
    result.value = await api.quiz(props.lesson.slug, answers.value, props.level)
    if (result.value.passed) emit('passed')
  })
function retry() {
  // Câu đúng rồi thì giữ nguyên, chỉ làm lại câu sai.
  answers.value = answers.value.map((a, i) => (result.value?.results[i]?.correct ? a : -1))
  result.value = null
}
const why = (i: number) => {
  const q = quiz.value[i]!
  const r = result.value!.results[i]!
  askTutor({ lesson: props.lesson.slug, about: 'Câu kiểm tra', passage: `${q.question}\nMình chọn: ${q.options[answers.value[i]!]}\nĐáp án đúng: ${q.options[r.answer]}\n${r.explanation}` })
}
const mark = (q: number, o: number) => {
  const r = result.value?.results[q]
  if (!r) return ''
  if (o === r.answer) return 'right'
  return o === answers.value[q] ? 'wrong' : ''
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <h2>Kiểm tra {{ level === 'basic' ? 'nhanh' : `mức ${levels[level].label}` }}</h2>
    <div class="questions">
    <fieldset v-for="(q, i) in quiz" :key="i">
      <legend>{{ i + 1 }}. <RichText :text="q.question" :lesson="lesson.slug" /></legend>
      <label v-for="(option, o) in q.options" :key="o" :class="mark(i, o)">
        <input v-model="answers[i]" type="radio" :name="`q${i}`" :value="o" :disabled="Boolean(result)" />
        <span>{{ option }}<b v-if="mark(i, o) === 'right'"> (đáp án đúng)</b><b v-if="mark(i, o) === 'wrong'"> (bạn chọn, chưa đúng)</b></span>
      </label>
      <p v-if="result" class="mut"><RichText :text="result.results[i]?.explanation" :lesson="lesson.slug" /></p>
      <p v-if="result && !result.results[i]?.correct"><button type="button" @click="why(i)">Vì sao mình sai?</button></p>
    </fieldset>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="result" role="status"><strong>{{ result.passed ? level === 'basic' ? 'Đúng hết, bài này đã xong.' : `Đúng hết, bạn đã xong mức ${levels[level].label}.` : `Đúng ${result.score} trên ${quiz.length}. Đọc phần giải thích rồi làm lại nhé.` }}</strong></p>
    <p class="row">
      <button v-if="!result" class="go" :disabled="busy || !ready">Chấm bài</button>
      <button v-else type="button" @click="retry">Làm lại</button>
      <span v-if="!result && !ready" class="mut">Chọn đáp án cho cả {{ quiz.length }} câu.</span>
    </p>
  </form>
</template>

<style scoped>
.questions { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 28px clamp(24px, 3vw, 44px); }
fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; align-content: start; }
legend { font-weight: 600; font-size: 18px; padding: 0; margin-bottom: 8px; }
label { display: flex; gap: 12px; align-items: flex-start; padding: 11px 14px; border: 1px solid var(--line); border-radius: 14px; cursor: pointer; }
label:hover { border-color: currentColor; }
input { width: 20px; height: 20px; min-height: 0; flex: none; margin: 2px 0 0; padding: 0; accent-color: var(--fill); }
.right { border: 2px solid var(--ok); }
.wrong { border: 2px solid var(--bad); }
</style>
