// 離線佇列補送
// 建單一律先寫 IndexedDB(見 useOrders),本模組負責把 pending 訂單送上 Supabase:
// - 建單後立即嘗試
// - window 'online' 事件觸發
// - 前景每 15 秒輪詢(攤位熱點斷線是常態)

import { ref } from 'vue'
import { supabase } from './supabase'
import { markSynced, markSyncError, pendingOrders, pendingCount } from './db'
import type { LocalOrder } from './types'

export const unsyncedCount = ref(0)

let flushing = false
let timer: ReturnType<typeof setInterval> | null = null

export async function refreshUnsyncedCount() {
  unsyncedCount.value = await pendingCount()
}

async function pushOrder(order: LocalOrder): Promise<void> {
  const { data, error } = await supabase!.rpc('create_order', {
    p_id: order.id,
    p_store_id: order.store_id,
    p_total: order.total,
    p_note: order.note || null,
    p_device_id: order.device_id,
    p_created_at: order.created_at,
    p_items: order.items.map((i) => ({
      menu_item_id: i.menu_item_id,
      item_name: i.item_name,
      unit_price: i.unit_price,
      qty: i.qty,
      selected_options: i.selected_options,
      note: i.note || null,
    })),
  })
  if (error) throw new Error(error.message)
  // server 配發的正式單號(可能與本地暫編不同,收據以本地號為準 — handoff R3)
  await markSynced(order.id, data as number)
}

/** 把佇列裡所有 pending 訂單依序補送;任何一筆失敗就中斷等下一輪 */
export async function flushQueue(): Promise<void> {
  if (flushing || !supabase || !navigator.onLine) {
    await refreshUnsyncedCount()
    return
  }
  flushing = true
  try {
    for (const order of await pendingOrders()) {
      try {
        await pushOrder(order)
      } catch (e) {
        await markSyncError(order.id, e instanceof Error ? e.message : String(e))
        break
      }
    }
  } finally {
    flushing = false
    await refreshUnsyncedCount()
  }
}

export function startSyncLoop() {
  if (timer) return
  window.addEventListener('online', () => void flushQueue())
  timer = setInterval(() => void flushQueue(), 15_000)
  void flushQueue()
}
