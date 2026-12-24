<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FormField from '@/components/FormField.vue'
import { useAction } from '@/composables/useAction'
import { useAuth } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const { busy, error, fieldErrors, act } = useAction()
const isRegister = computed(() => route.name === 'register')
const form = reactive({ name: '', email: '', password: '', password_confirmation: '' })

const submit = () =>
  act(async () => {
    await (isRegister.value ? auth.register({ ...form }) : auth.login({ email: form.email, password: form.password }))
    const next = String(route.query.tiep ?? '/')
    // Chỉ nhận đường dẫn nội bộ để không bị lợi dụng chuyển sang trang khác.
    await router.replace(/^\/(?![/\\])/.test(next) ? next : '/')
  })
</script>

<template>
  <section class="band">
    <form class="stack narrow" novalidate @submit.prevent="submit">
      <h1>{{ isRegister ? 'Tạo tài khoản' : 'Đăng nhập' }}</h1>
      <p v-if="route.query.moi" class="model">Đã đổi mật khẩu. Bạn đăng nhập bằng mật khẩu mới nhé.</p>
      <p v-else class="mut">Kết quả từng buổi được lưu lại để bạn biết mình yếu chủ đề nào.</p>
      <FormField v-if="isRegister" v-model="form.name" name="name" label="Tên của bạn" autocomplete="name" :errors="fieldErrors.name" />
      <FormField v-model="form.email" name="email" type="email" label="Email" autocomplete="email" :errors="fieldErrors.email" />
      <FormField v-model="form.password" name="password" type="password" :label="isRegister ? 'Mật khẩu, từ 8 ký tự' : 'Mật khẩu'" :autocomplete="isRegister ? 'new-password' : 'current-password'" :errors="fieldErrors.password" />
      <FormField v-if="isRegister" v-model="form.password_confirmation" name="password_confirmation" type="password" label="Nhập lại mật khẩu" autocomplete="new-password" />
      <p v-if="error && !Object.keys(fieldErrors).length" class="error" role="alert">{{ error }}</p>
      <button class="go" :disabled="busy">{{ isRegister ? 'Tạo tài khoản' : 'Đăng nhập' }}</button>
      <p v-if="isRegister"><RouterLink :to="{ name: 'login', query: route.query }">Đã có tài khoản? Đăng nhập</RouterLink></p>
      <p v-else class="row links">
        <RouterLink :to="{ name: 'register', query: route.query }">Chưa có tài khoản? Đăng ký</RouterLink>
        <RouterLink to="/quen-mat-khau">Quên mật khẩu</RouterLink>
      </p>
    </form>
  </section>
</template>

<style scoped>
.links { justify-content: space-between; }
</style>
