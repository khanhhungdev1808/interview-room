<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { useAction } from '@/composables/useAction'
import type { InterviewSession } from '@/types'

const props = defineProps<{ session: InterviewSession }>()
const router = useRouter()
const { busy, error, act } = useAction()
const token = ref(props.session.share_token)
const copied = ref(false)
const link = computed(() => (token.value ? location.origin + router.resolve({ name: 'shared', params: { token: token.value } }).href : ''))

const share = () => act(async () => (token.value = (await api.share(props.session.id)).share_token))
const stop = () => act(async () => (await api.unshare(props.session.id), (token.value = null)))
async function copy() {
  // Trang chạy http ngoài localhost không có clipboard; link vẫn nằm trong ô để tự chép.
  copied.value = await navigator.clipboard?.writeText(link.value).then(() => true, () => false) ?? false
}
</script>

<template>
  <div class="stack">
    <h2>Nhờ người khác góp ý</h2>
    <template v-if="token">
      <p class="mut">Ai có link này đều xem được câu hỏi, câu trả lời và điểm của buổi. Tên và email của bạn không hiện.</p>
      <div class="row">
        <input :value="link" readonly aria-label="Link chia sẻ" @focus="($event.target as HTMLInputElement).select()" />
        <button @click="copy">{{ copied ? 'Đã chép' : 'Chép link' }}</button>
        <button :disabled="busy" @click="stop">Ngừng chia sẻ</button>
      </div>
    </template>
    <template v-else>
      <p class="mut">Tạo link để bạn bè hoặc người hướng dẫn xem bài mà không cần tài khoản.</p>
      <p><button :disabled="busy" @click="share">Tạo link chia sẻ</button></p>
    </template>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
input { flex: 1 1 260px; width: auto; }
</style>
