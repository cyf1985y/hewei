// 單一共用帳號登入(整間店同帳號,session 由 supabase-js 持久化於 localStorage)
import { ref } from 'vue'
import { supabase, isDemoMode } from '../lib/supabase'

const authed = ref(false)
const checked = ref(false)

export function useAuth() {
  async function checkSession(): Promise<boolean> {
    if (isDemoMode) {
      authed.value = true
      checked.value = true
      return true
    }
    const { data } = await supabase!.auth.getSession()
    authed.value = !!data.session
    checked.value = true
    return authed.value
  }

  async function login(email: string, password: string): Promise<string | null> {
    const { error } = await supabase!.auth.signInWithPassword({ email, password })
    if (error) return error.message
    authed.value = true
    return null
  }

  return { authed, checked, checkSession, login }
}
