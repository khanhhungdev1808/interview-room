<script setup lang="ts">
import RichText from './RichText.vue'
import type { Explanation } from '@/types'

defineProps<{ turn: Explanation; lesson?: string }>()
defineEmits<{ retry: [question: string] }>()
</script>

<template>
  <div class="turn">
    <p class="mine">{{ turn.question }}</p>
    <p v-if="turn.status === 'pending'" class="mut" role="status">Đang nghĩ cách giải thích…</p>
    <p v-else-if="turn.status === 'failed'" class="error">Chưa trả lời được câu này. <button type="button" @click="$emit('retry', turn.question)">Hỏi lại</button></p>
    <div v-else-if="turn.answer" class="reply">
      <p><strong><RichText :text="turn.answer.short" :lesson="lesson" /></strong></p>
      <p v-if="turn.answer.detail" class="pre"><RichText :text="turn.answer.detail" :lesson="lesson" /></p>
      <p v-if="turn.answer.example" class="example pre"><b>Ví dụ:</b> <RichText :text="turn.answer.example" :lesson="lesson" /></p>
    </div>
  </div>
</template>

<style scoped>
.turn, .reply { display: grid; gap: 10px; }
.mine { justify-self: end; max-width: 88%; padding: 9px 15px; border-radius: 18px 18px 4px 18px; background: var(--deep); color: #fff; }
.example { background: var(--soft); border-radius: 12px; padding: 12px 15px; }
</style>
