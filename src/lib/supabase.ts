import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * 未設定 .env 時為 null → App 進入「示範模式」:
 * 用內建範例菜單、跳過登入、訂單留在本地佇列。
 * 方便 Supabase 專案建好前就能開發與試操作。
 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

export const isDemoMode = supabase === null
