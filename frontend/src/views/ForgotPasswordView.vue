<script setup lang="ts">
import { ref } from 'vue'
import { api } from '@/api'
import FormField from '@/components/FormField.vue'
import { useAction } from '@/composables/useAction'

const { busy, error, fieldErrors, act } = useAction()
const email = ref('')
const sent = ref('')
const submit = () => act(async () => (sent.value = (await api.forgotPassword(email.value)).message))
</script>

<template>
  <section class="band">
    <div v-if="sent" class="stack narrow" role="status">
      <h1>Kiểm tra hộp thư</h1>
      <p>{{ sent }} Link dùng được trong 60 phút.</p>
      <p><RouterLink to="/dang-nhap" class="btn">Về trang đăng nhập</RouterLink></p>
    </div>
    <form v-else class="stack narrow" novalidate @submit.prevent="submit">
      <h1>Quên mật khẩu</h1>
      <p class="mut">Nhập email đã đăng ký, chúng tôi gửi link để bạn đặt mật khẩu mới.</p>
      <FormField v-model="email" name="email" type="email" label="Email" autocomplete="email" :errors="fieldErrors.email" />
      <p v-if="error && !fieldErrors.email" class="error" role="alert">{{ error }}</p>
      <button class="go" :disabled="busy">Gửi link</button>
    </form>
  </section>
</template>
