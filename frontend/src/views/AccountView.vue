<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import FormField from '@/components/FormField.vue'
import { useAction } from '@/composables/useAction'
import { useAuth } from '@/stores/auth'

const auth = useAuth()
const router = useRouter()
const name = ref(auth.user?.name ?? '')
const password = reactive({ current_password: '', password: '', password_confirmation: '' })
const deletePassword = ref('')
const confirming = ref(false)
const saved = ref('')
const profile = useAction()
const change = useAction()
const removal = useAction()
const leaving = useAction()
/** Lỗi không gắn với ô nào (mất mạng, thao tác quá nhanh) cũng phải hiện, không thì bấm nút như không có gì xảy ra. */
const general = (a: ReturnType<typeof useAction>) => (Object.keys(a.fieldErrors.value).length ? '' : a.error.value)

const saveName = () =>
  profile.act(async () => {
    saved.value = ''
    auth.user = await api.updateProfile(name.value)
    saved.value = 'name'
  })
const savePassword = () =>
  change.act(async () => {
    saved.value = ''
    await api.changePassword(password)
    Object.assign(password, { current_password: '', password: '', password_confirmation: '' })
    saved.value = 'password'
  })
const logout = () => leaving.act(async () => (await auth.logout(), router.push('/')))
const remove = () =>
  removal.act(async () => {
    await api.deleteAccount(deletePassword.value)
    auth.forget()
    await router.push('/')
  })
</script>

<template>
  <section class="band">
    <div class="stack">
      <h1>Tài khoản</h1>
      <p class="row">{{ auth.user?.email }} <button :disabled="leaving.busy.value" @click="logout">Đăng xuất</button></p>
      <p v-if="leaving.error.value" class="error" role="alert">{{ leaving.error.value }}</p>
    </div>
    <div class="cols forms">
      <form class="stack" novalidate @submit.prevent="saveName">
        <h2>Tên hiển thị</h2>
        <FormField v-model="name" name="name" label="Tên của bạn" autocomplete="name" :errors="profile.fieldErrors.value.name" />
        <p class="row"><button :disabled="profile.busy.value">Lưu tên</button><span v-if="saved === 'name'" role="status">Đã lưu.</span></p>
        <p v-if="general(profile)" class="error" role="alert">{{ general(profile) }}</p>
      </form>
      <form class="stack" novalidate @submit.prevent="savePassword">
        <h2>Đổi mật khẩu</h2>
        <FormField v-model="password.current_password" name="current_password" type="password" label="Mật khẩu hiện tại" autocomplete="current-password" :errors="change.fieldErrors.value.current_password" />
        <FormField v-model="password.password" name="password" type="password" label="Mật khẩu mới, từ 8 ký tự" autocomplete="new-password" :errors="change.fieldErrors.value.password" />
        <FormField v-model="password.password_confirmation" name="password_confirmation" type="password" label="Nhập lại mật khẩu mới" autocomplete="new-password" />
        <p class="row"><button :disabled="change.busy.value">Đổi mật khẩu</button><span v-if="saved === 'password'" role="status">Đã đổi.</span></p>
        <p v-if="general(change)" class="error" role="alert">{{ general(change) }}</p>
      </form>
      <form class="stack" novalidate @submit.prevent="remove">
        <h2>Xoá tài khoản</h2>
        <p class="mut">Xoá luôn mọi buổi phỏng vấn, điểm và lịch ôn. Không khôi phục lại được.</p>
        <p v-if="!confirming"><button type="button" @click="confirming = true">Tôi muốn xoá tài khoản</button></p>
        <template v-else>
          <FormField v-model="deletePassword" name="delete_password" type="password" label="Nhập mật khẩu để xác nhận" autocomplete="current-password" :errors="removal.fieldErrors.value.current_password" />
          <p class="row"><button class="go" :disabled="removal.busy.value">Xoá vĩnh viễn</button><button type="button" @click="confirming = false">Giữ lại</button></p>
          <p v-if="general(removal)" class="error" role="alert">{{ general(removal) }}</p>
        </template>
      </form>
    </div>
  </section>
</template>

<style scoped>
.forms { margin-top: 36px; gap: 40px 56px; }
.forms form { align-content: start; }
</style>
