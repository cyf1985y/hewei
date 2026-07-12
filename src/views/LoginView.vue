<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { login } = useAuth()

const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  busy.value = true
  error.value = ''
  const err = await login(email.value.trim(), password.value)
  busy.value = false
  if (err) {
    error.value = '登入失敗:' + err
    return
  }
  router.replace({ name: 'order' })
}
</script>

<template>
  <div class="login">
    <h1>🍗 雞排攤 POS</h1>
    <p class="hint">輸入店家共用帳號,登入一次後會保持登入</p>
    <form @submit.prevent="submit">
      <input v-model="email" type="email" placeholder="Email" autocomplete="username" required />
      <input v-model="password" type="password" placeholder="密碼" autocomplete="current-password" required />
      <button type="submit" :disabled="busy">{{ busy ? '登入中…' : '登入' }}</button>
      <p v-if="error" class="error">{{ error }}</p>
    </form>
  </div>
</template>

<style scoped>
.login {
  max-width: 400px;
  margin: 0 auto;
  padding: 48px 24px;
  text-align: center;
}
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 24px;
}
.hint {
  color: var(--muted);
}
.error {
  color: var(--danger);
}
</style>
