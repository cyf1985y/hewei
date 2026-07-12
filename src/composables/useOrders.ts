// 建單(offline-first 核心)與列印
// 順序:寫 IndexedDB(本地佇列)→ 立即可印 → 背景補送 Supabase
import { ref } from 'vue'
import { getDeviceId, nextLocalNumber, saveOrder, todayOrders } from '../lib/db'
import { flushQueue, refreshUnsyncedCount } from '../lib/sync'
import { buildReceipt } from '../lib/receipt'
import { printBytes, printerState } from '../lib/printer'
import type { CartLine, LocalOrder } from '../lib/types'

const recentOrders = ref<LocalOrder[]>([])

export function useOrders() {
  async function refreshRecent() {
    recentOrders.value = await todayOrders()
  }

  /** 建單:先落地本地佇列(此刻訂單已成立),再背景送出 */
  async function submitOrder(
    storeId: string,
    lines: CartLine[],
    total: number,
    note: string,
  ): Promise<LocalOrder> {
    const order: LocalOrder = {
      id: crypto.randomUUID(),
      store_id: storeId,
      local_number: await nextLocalNumber(storeId),
      server_number: null,
      sync_status: 'pending',
      sync_error: null,
      total,
      note,
      device_id: await getDeviceId(),
      created_at: new Date().toISOString(),
      // 深拷貝成純物件:reactive proxy 無法 structured clone 進 IndexedDB
      items: JSON.parse(JSON.stringify(lines)) as CartLine[],
    }
    await saveOrder(order)
    await refreshUnsyncedCount()
    void flushQueue() // 背景補送,不阻塞列印與下一單
    void refreshRecent()
    return order
  }

  /** 印收據;失敗丟例外,由呼叫端顯示「重印」(訂單不受影響) */
  async function printOrder(order: LocalOrder, storeName: string): Promise<void> {
    const bytes = buildReceipt(order, storeName, printerState.encoding)
    await printBytes(bytes)
  }

  return { submitOrder, printOrder, recentOrders, refreshRecent }
}
