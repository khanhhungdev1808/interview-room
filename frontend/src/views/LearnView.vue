<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import ChoiceGroup from '@/components/ChoiceGroup.vue'
import { useAction } from '@/composables/useAction'
import { priorities } from '@/priorities'
import { useAuth } from '@/stores/auth'
import type { LessonGroup } from '@/types'

const auth = useAuth()
const { error, act } = useAction()
const groups = ref<LessonGroup[]>([])
const search = ref('')
const priority = ref<0 | 1 | 2 | 3>(0)

const load = () => act(async () => (groups.value = await api.lessons()))
onMounted(load)

const all = computed(() => groups.value.flatMap((g) => g.lessons))
const done = computed(() => all.value.filter((l) => l.completed).length)
/** Bài nên học tiếp: ưu tiên cao trước, cùng mức thì theo thứ tự nhóm. */
const next = computed(() => [1, 2, 3].flatMap((p) => all.value.filter((l) => l.priority === p)).find((l) => !l.completed))

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const shown = computed(() => {
  const words = plain(search.value).split(/\s+/).filter(Boolean)
  return groups.value
    .map((g) => ({
      ...g,
      lessons: g.lessons.filter((l) => {
        const text = plain([l.title, l.what, ...l.terms].join(' '))
        return (!priority.value || l.priority === priority.value) && words.every((w) => text.includes(w))
      }),
    }))
    .filter((g) => g.lessons.length)
})
</script>

<template>
  <section class="band deep">
    <div class="stack">
      <template v-if="!all.length">
        <h1 class="hero">{{ error || 'Đang mở bài học…' }}</h1>
        <p v-if="error"><button class="go" @click="load">Thử lại</button></p>
      </template>
      <template v-else>
        <h1 class="hero">{{ next ? `Học tiếp: ${next.title}` : 'Bạn đã học xong mọi bài' }}</h1>
        <p v-if="next" class="say lead">{{ next.what }}</p>
        <p class="row">
          <RouterLink v-if="next" :to="`/hoc/${next.slug}`" class="btn go">Vào bài này</RouterLink>
          <RouterLink v-if="!auth.user" to="/dang-nhap?tiep=/hoc" class="btn ghost">Đăng nhập để lưu tiến độ</RouterLink>
        </p>
        <div class="path">
          <div v-for="g in groups" :key="g.key">
            <span>{{ g.label }}</span>
            <i><b :style="{ width: `${(g.lessons.filter((l) => l.completed).length / g.lessons.length) * 100}%` }" /></i>
            <span class="say">{{ g.lessons.filter((l) => l.completed).length }}/{{ g.lessons.length }}</span>
          </div>
        </div>
        <p class="say">{{ done }} trên {{ all.length }} bài đã xong</p>
      </template>
    </div>
  </section>

  <section v-if="all.length" class="band">
    <div class="stack">
      <div class="tools">
        <label>Tìm bài hoặc thuật ngữ<input v-model="search" type="search" name="search" placeholder="kafka, index, partition…" /></label>
        <ChoiceGroup v-model="priority" legend="Nên học lúc nào" :options="[{ value: 0, label: 'Tất cả' }, { value: 1, label: priorities[1] }, { value: 2, label: priorities[2] }, { value: 3, label: priorities[3] }]" />
      </div>
      <p v-if="!shown.length" role="status">Không có bài nào khớp. Thử từ khoá ngắn hơn hoặc chọn "Tất cả".</p>
      <section v-for="g in shown" :key="g.key" class="group">
        <h2>{{ g.label }}</h2>
        <ul>
          <li v-for="l in g.lessons" :key="l.slug">
            <RouterLink :to="`/hoc/${l.slug}`">
              <strong>{{ l.title }}</strong>
              <span class="mut">{{ l.what }}</span>
              <span class="tag" :class="{ ok: l.completed }">{{ l.completed ? 'Đã xong' : priorities[l.priority] }}</span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

<style scoped>
.lead { max-width: 65ch; }
.path { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 10px 36px; margin-top: 10px; }
.path div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(60px, 110px) 34px; gap: 12px; align-items: center; }
.path i { height: 8px; border-radius: 4px; background: #ffffff33; overflow: hidden; }
.path b { display: block; height: 100%; background: var(--lime); }
.tools { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 16px 36px; }
.tools label:first-child { display: grid; gap: 8px; font-weight: 600; align-content: start; }
.tools input[type='search'] { font-weight: 400; }
.group { margin-top: 24px; }
ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 0 36px; }
li { margin: 0; border-top: 1px solid var(--line); }
li a { display: grid; gap: 4px; padding: 14px 0 18px; text-decoration: none; height: 100%; align-content: start; }
li strong { font-size: 18px; }
li a:hover strong { text-decoration: underline; }
.tag { font-size: 14px; font-weight: 600; }
.ok { color: light-dark(#00694f, #8fdcbc); }
</style>
