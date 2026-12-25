<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import RichText from './RichText.vue'
import { glossary, split, type Entry } from '@/glossary'
import { askTutor, closeHelp, help } from '@/help'
import { useRoute } from 'vue-router'

const card = ref<HTMLElement>()
const route = useRoute()
const entry = computed(() => help.term?.entry)
/** Bài nói kỹ hơn về từ này. Đang đứng sẵn ở bài đó thì không cần dẫn. */
const lesson = computed(() => {
  const found = entry.value?.lesson ?? entry.value?.more
  return found && route.path !== `/hoc/${found.slug}` ? found : undefined
})
/** Từ lạ nằm ngay trong lời giải thích cũng bấm tiếp được, trừ chính từ đang xem. */
const context = computed(() => entry.value?.lesson?.slug ?? help.term?.lesson)
const body = computed(() => {
  const e = entry.value
  const seen = new Set<Entry>(glossary.value?.entries.filter((x) => x.term === e?.term))
  const cut = (text = '') => split(glossary.value, text, context.value, seen)
  return { what: cut(e?.what), does: cut(e?.does), role: cut(e?.role), example: cut(e?.example) }
})
const style = ref({})

watch(() => help.term, async (term) => {
  if (!term) return
  await nextTick()
  const box = card.value!.getBoundingClientRect()
  // Mở từ ô tìm nhanh thì không có chữ nào để bám vào, đặt giữa màn hình. Điện thoại luôn mở ở đáy.
  if (innerWidth <= 640) style.value = {}
  else if (!term.at) style.value = { left: `${(innerWidth - box.width) / 2}px`, top: `${scrollY + innerHeight * 0.18}px` }
  else {
    const below = term.at.bottom + box.height + 16 < innerHeight
    style.value = {
      left: `${Math.max(12, Math.min(term.at.left - 12, innerWidth - box.width - 24))}px`,
      top: `${scrollY + (below ? term.at.bottom + 8 : Math.max(8, term.at.top - box.height - 8))}px`,
    }
  }
  card.value!.focus({ preventScroll: true })
})
watch(() => route.fullPath, () => (help.term = null))

const outside = (e: Event) => help.term && !card.value?.contains(e.target as Node) && !(e.target as Element).closest?.('.term') && (help.term = null)
onMounted(() => addEventListener('pointerdown', outside))
onUnmounted(() => removeEventListener('pointerdown', outside))
</script>

<template>
  <div v-if="entry" ref="card" class="card" role="dialog" :aria-label="`Giải thích: ${entry.term}`" tabindex="-1" :style="style" @keydown.esc="closeHelp">
    <button v-if="help.term?.back" type="button" class="quiet back" @click="help.term = help.term.back">Quay lại {{ help.term.back.entry.term }}</button>
    <h3>{{ entry.term }} <small v-if="entry.en">({{ entry.en }})</small></h3>
    <p><RichText :parts="body.what" :lesson="context" /></p>
    <p v-if="entry.does"><b>Làm gì:</b> <RichText :parts="body.does" :lesson="context" /></p>
    <p v-if="entry.role"><b>Vai trò:</b> <RichText :parts="body.role" :lesson="context" /></p>
    <p v-if="entry.example"><b>Ví dụ:</b> <RichText :parts="body.example" :lesson="context" /></p>
    <p class="row">
      <RouterLink v-if="lesson" :to="{ path: `/hoc/${lesson.slug}`, query: entry.lesson && entry.term !== lesson.title ? { tu: entry.term } : {} }" class="btn go">Học bài {{ lesson.title }}</RouterLink>
      <button type="button" @click="askTutor({ lesson: help.term?.lesson ?? entry.lesson?.slug, passage: [`${entry.term}: ${entry.what}`, entry.example].filter(Boolean).join('\n'), about: entry.term })">Vẫn chưa hiểu</button>
    </p>
    <button type="button" class="quiet x" aria-label="Đóng" @click="closeHelp">×</button>
  </div>
</template>

<style scoped>
.card { position: absolute; z-index: 8; width: min(400px, calc(100vw - 24px)); display: grid; gap: 10px; padding: 18px 20px 20px; background: var(--bg); color: var(--ink); border: 3px solid var(--ink); border-radius: 18px; box-shadow: 0 10px 30px #0f211d33; animation: rise 0.16s ease-out; }
.card:focus { outline: none; }
h3 { font-size: 21px; padding-right: 36px; }
.back { justify-self: start; min-height: 32px; padding: 0; text-decoration: underline; text-underline-offset: 4px; }
small { font-size: 16px; font-weight: 500; color: var(--mut); }
.btn, .row button { font-size: 15px; padding-inline: 16px; }
.x { position: absolute; right: 6px; top: 6px; width: 44px; min-height: 44px; padding: 0; font-size: 26px; line-height: 1; }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } }
@media (max-width: 640px) { .card { position: fixed; inset: auto 0 0; width: 100%; max-height: 80dvh; overflow-y: auto; border-width: 3px 0 0; border-radius: 22px 22px 0 0; padding-bottom: 28px; } }
</style>
