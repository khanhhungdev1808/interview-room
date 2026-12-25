<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import SessionResult from '@/components/SessionResult.vue'
import { useAction } from '@/composables/useAction'
import type { InterviewSession } from '@/types'

const props = defineProps<{ token: string }>()
const { error, act } = useAction()
const session = ref<InterviewSession | null>(null)
onMounted(() => act(async () => (session.value = await api.shared(props.token))))
</script>

<template>
  <SessionResult v-if="session" :session="session" shared />
  <section v-else class="band wash">
    <div class="stack">
      <h1 class="hero">{{ error ? 'Kết quả này không còn được chia sẻ.' : 'Đang mở kết quả…' }}</h1>
      <p v-if="error"><RouterLink to="/luyen" class="btn go">Tự luyện một buổi</RouterLink></p>
    </div>
  </section>
</template>
