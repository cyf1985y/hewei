// 領域型別 — 對應 supabase/migrations/0001_init.sql

export interface Store {
  id: string
  name: string
}

export interface Option {
  id: string
  name: string
  price_delta: number
  sort_order: number
}

export interface OptionGroup {
  id: string
  name: string
  sort_order: number
  options: Option[]
}

export interface MenuItem {
  id: string
  name: string
  price: number
  is_sold_out: boolean
  is_active: boolean
  sort_order: number
  option_group_ids: string[]
}

/** 啟動時整包快取進 IndexedDB 的菜單快照 */
export interface MenuSnapshot {
  store: Store
  items: MenuItem[]
  groups: OptionGroup[]
  fetched_at: string
}

export interface SelectedOption {
  group: string
  option: string
  delta: number
}

/** 購物車一行(同品項同客製會合併) */
export interface CartLine {
  menu_item_id: string
  item_name: string   // 快照
  unit_price: number  // 基礎單價快照(不含選項加價)
  qty: number
  selected_options: SelectedOption[]
  note: string
}

/** 一行的小計 =(單價 + 選項加價總和)× 數量 */
export function lineTotal(line: CartLine): number {
  const delta = line.selected_options.reduce((s, o) => s + o.delta, 0)
  return (line.unit_price + delta) * line.qty
}

export type SyncStatus = 'pending' | 'synced' | 'error'

/** 本地訂單(離線佇列的單位;synced 後仍保留供當日查詢/重印) */
export interface LocalOrder {
  id: string             // 裝置端產生 uuid,同步時作為冪等鍵
  store_id: string
  local_number: number   // 本地暫編當日流水號,收據以此為準(handoff R3)
  server_number: number | null
  sync_status: SyncStatus
  sync_error: string | null
  total: number
  note: string
  device_id: string
  created_at: string     // ISO
  items: CartLine[]
}
