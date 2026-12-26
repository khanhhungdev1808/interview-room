<script setup lang="ts">
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import FormField from '@/components/FormField.vue'
import { useAction } from '@/composables/useAction'

const router = useRouter()
const { busy, error, fieldErrors, act } = useAction()
// Lấy từ fullPath vì route.hash đã được giải mã một lần, giải mã thêm lần nữa thì dấu + trong email thành dấu cách.
const link = new URLSearchParams(useRoute().fullPath.split('#')[1])
const token = link.get('token') ?? ''
const email = link.get('email') ?? ''
const form = reactive({ password: '', password_confirmation: '' })

const submit = () =>
  act(async () => {
    await api.resetPassword({ token, email, ...form })
    await router.replace({ name: 'login', query: { moi: 1 } })
  })
</script>

<template>
  <section class="band">
    <div v-if="!token || !email" class="stack narrow">
      <h1>Link không đầy đủ</h1>
      <p>Hãy mở lại đúng link trong email, hoặc yêu cầu link mới.</p>
      <p><RouterLink to="/quen-mat-khau" class="btn">Yêu cầu link mới</RouterLink></p>
    </div>
    <form v-else class="stack narrow" novalidate @submit.prevent="submit">
      <h1>Đặt mật khẩu mới</h1>
      <p class="mut">Cho tài khoản {{ email }}. Các thiết bị khác sẽ bị đăng xuất.</p>
      <FormField v-model="form.password" name="password" type="password" label="Mật khẩu mới, từ 8 ký tự" autocomplete="new-password" :errors="fieldErrors.password" />
      <FormField v-model="form.password_confirmation" name="password_confirmation" type="password" label="Nhập lại mật khẩu" autocomplete="new-password" />
      <p v-if="error && !fieldErrors.password" class="error" role="alert">{{ error }}</p>
      <button class="go" :disabled="busy">Đổi mật khẩu</button>
    </form>
  </section>
</template>
