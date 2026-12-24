<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api'
import { errorText } from '@/format'
import { useAuth } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const isRegister = computed(() => route.name === 'register')
const form = reactive({ name: '', email: '', password: '', password_confirmation: '' })
const errors = ref<Record<string, string[]>>({})
const message = ref('')
const busy = ref(false)

const fields = computed(() => [
  ...(isRegister.value ? [{ key: 'name' as const, label: 'Tên của bạn', type: 'text', auto: 'name' }] : []),
  { key: 'email' as const, label: 'Email', type: 'email', auto: 'email' },
  { key: 'password' as const, label: isRegister.value ? 'Mật khẩu, từ 8 ký tự' : 'Mật khẩu', type: 'password', auto: isRegister.value ? 'new-password' : 'current-password' },
  ...(isRegister.value ? [{ key: 'password_confirmation' as const, label: 'Nhập lại mật khẩu', type: 'password', auto: 'new-password' }] : []),
])

async function submit() {
  busy.value = true
  errors.value = {}
  message.value = ''
  try {
    await (isRegister.value ? auth.register({ ...form }) : auth.login({ email: form.email, password: form.password }))
    const next = String(route.query.tiep ?? '/')
    // Chỉ nhận đường dẫn nội bộ để không bị lợi dụng chuyển sang trang khác.
    await router.replace(/^\/(?!\/)/.test(next) ? next : '/')
  } catch (e) {
    if (e instanceof ApiError) errors.value = e.errors
    if (!Object.keys(errors.value).length) message.value = errorText(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="band">
    <form class="stack" novalidate @submit.prevent="submit">
      <h1>{{ isRegister ? 'Tạo tài khoản' : 'Đăng nhập' }}</h1>
      <p class="mut">Kết quả từng buổi được lưu lại để bạn biết mình yếu chủ đề nào.</p>
      <label v-for="f in fields" :key="f.key">
        {{ f.label }}
        <input v-model="form[f.key]" :name="f.key" :type="f.type" :autocomplete="f.auto" :aria-invalid="Boolean(errors[f.key])" />
        <span v-if="errors[f.key]" class="error">{{ errors[f.key]![0] }}</span>
      </label>
      <p v-if="message" class="error" role="alert">{{ message }}</p>
      <button class="go" :disabled="busy">{{ isRegister ? 'Tạo tài khoản' : 'Đăng nhập' }}</button>
      <p>
        <RouterLink v-if="isRegister" :to="{ name: 'login', query: route.query }">Đã có tài khoản? Đăng nhập</RouterLink>
        <RouterLink v-else :to="{ name: 'register', query: route.query }">Chưa có tài khoản? Đăng ký</RouterLink>
      </p>
    </form>
  </section>
</template>

<style scoped>
form { max-width: 440px; }
h1 { font-size: 34px; }
label { display: grid; gap: 6px; font-weight: 600; }
input, .error { font-weight: 400; }
</style>
