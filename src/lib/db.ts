// IndexedDB 存取層(idb)
// - kv:菜單快照、裝置設定、本地流水號計數器
// - orders:本地訂單(離線佇列 + 當日查詢/重印)

import { openDB, type IDBPDatabase } from 'idb'
import type { LocalOrder, MenuSnapshot } from './types'

let dbPromise: Promise<IDBPDatabase> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB('chicken-pos', 1, {
      upgrade(db) {
        db.createObjectStore('kv')
        const orders = db.createObjectStore('orders', { keyPath: 'id' })
        orders.createIndex('by_created', 'created_at')
        orders.createIndex('by_sync', 'sync_status')
      },
    })
  }
  return dbPromise
}

// ---------- kv ----------
export async function getKV<T>(key: string): Promise<T | undefined> {
  return (await getDB()).get('kv', key)
}
export async function setKV(key: string, value: unknown): Promise<void> {
  await (await getDB()).put('kv', value, key)
}

// ---------- 菜單快照 ----------
export const getMenuSnapshot = () => getKV<MenuSnapshot>('menu')
export const setMenuSnapshot = (snap: MenuSnapshot) => setKV('menu', snap)

// ---------- 裝置 ID ----------
export async function getDeviceId(): Promise<string> {
  let id = await getKV<string>('device_id')
  if (!id) {
    id = 'dev-' + crypto.randomUUID().slice(0, 8)
    await setKV('device_id', id)
  }
  return id
}

/** 以裝置本地時間認定「當日」(台灣攤位,裝置即當地時區) */
export function todayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 本地暫編當日流水號(每日重置;同步後 server 可能重編,收據以本地號為準) */
export async function nextLocalNumber(storeId: string): Promise<number> {
  const key = `counter:${storeId}:${todayKey()}`
  const current = (await getKV<number>(key)) ?? 0
  const next = current + 1
  await setKV(key, next)
  return next
}

// ---------- 訂單 ----------
export async function saveOrder(order: LocalOrder): Promise<void> {
  await (await getDB()).put('orders', order)
}

export async function getOrder(id: string): Promise<LocalOrder | undefined> {
  return (await getDB()).get('orders', id)
}

/** 待補送訂單,依建立時間排序(先進先送,流水號才不會亂跳) */
export async function pendingOrders(): Promise<LocalOrder[]> {
  const list: LocalOrder[] = await (await getDB()).getAllFromIndex('orders', 'by_sync', 'pending')
  return list.sort((a, b) => a.created_at.localeCompare(b.created_at))
}

export async function pendingCount(): Promise<number> {
  return (await getDB()).countFromIndex('orders', 'by_sync', 'pending')
}

/** 當日訂單(新的在前) */
export async function todayOrders(): Promise<LocalOrder[]> {
  const start = todayKey()
  const all: LocalOrder[] = await (await getDB()).getAll('orders')
  return all
    .filter((o) => o.created_at >= start)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function markSynced(id: string, serverNumber: number): Promise<void> {
  const order = await getOrder(id)
  if (!order) return
  order.sync_status = 'synced'
  order.server_number = serverNumber
  order.sync_error = null
  await saveOrder(order)
}

export async function markSyncError(id: string, message: string): Promise<void> {
  const order = await getOrder(id)
  if (!order) return
  // 保持 pending 讓補送機制持續重試;只記錄最後錯誤訊息供顯示
  order.sync_error = message
  await saveOrder(order)
}
