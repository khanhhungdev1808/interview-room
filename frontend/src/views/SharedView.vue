<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, ApiError } from '@/api'
import SessionResult from '@/components/SessionResult.vue'
import { useAction } from '@/composables/useAction'
import type { InterviewSession } from '@/types'

const props = defineProps<{ token: string }>()
const { busy, error, act } = useAction()
const session = ref<InterviewSession | null>(null)
/** Chủ buổi đã tắt link, khác với lỗi mạng thì thử lại được. */
const gone = ref(false)
const load = () =>
  act(async () => {
    try {
      session.value = await api.shared(props.token)
    } catch (e) {
      gone.value = e instanceof ApiError && e.status === 404
      throw e
    }
  })
onMounted(load)
</script>

<template>
  <SessionResult v-if="session" :session="session" shared />
  <section v-else class="band wash">
    <div class="stack">
      <h1 class="hero">{{ gone ? 'Kết quả này không còn được chia sẻ.' : error || 'Đang mở kết quả…' }}</h1>
      <p v-if="error && !gone"><button class="go" :disabled="busy" @click="load">Thử lại</button></p>
      <p v-if="gone"><RouterLink to="/luyen" class="btn go">Tự luyện một buổi</RouterLink></p>
    </div>
  </section>
</template>
