// 菜單載入:線上抓 Supabase → 快取 IndexedDB;離線用快取;示範模式用內建資料
import { ref, computed } from 'vue'
import { supabase, isDemoMode } from '../lib/supabase'
import { getMenuSnapshot, setMenuSnapshot } from '../lib/db'
import { demoMenu } from '../lib/demoData'
import type { MenuItem, MenuSnapshot, OptionGroup } from '../lib/types'

const snapshot = ref<MenuSnapshot | null>(null)
const loading = ref(false)
const loadError = ref('')

async function fetchFromSupabase(): Promise<MenuSnapshot> {
  const sb = supabase!
  const [stores, items, groups, options, links] = await Promise.all([
    sb.from('stores').select('id, name').limit(1),
    sb.from('menu_items').select('*').eq('is_active', true).order('sort_order'),
    sb.from('option_groups').select('*').order('sort_order'),
    sb.from('options').select('*').order('sort_order'),
    sb.from('menu_item_option_groups').select('*'),
  ])
  for (const r of [stores, items, groups, options, links]) {
    if (r.error) throw new Error(r.error.message)
  }
  if (!stores.data?.length) throw new Error('資料庫沒有店家,請先執行 seed 或後台建檔')

  const groupMap: OptionGroup[] = (groups.data ?? []).map((gr) => ({
    id: gr.id,
    name: gr.name,
    sort_order: gr.sort_order,
    options: (options.data ?? [])
      .filter((o) => o.group_id === gr.id)
      .map((o) => ({ id: o.id, name: o.name, price_delta: o.price_delta, sort_order: o.sort_order })),
  }))

  const menuItems: MenuItem[] = (items.data ?? []).map((it) => ({
    id: it.id,
    name: it.name,
    price: it.price,
    is_sold_out: it.is_sold_out,
    is_active: it.is_active,
    sort_order: it.sort_order,
    option_group_ids: (links.data ?? [])
      .filter((l) => l.menu_item_id === it.id)
      .map((l) => l.option_group_id),
  }))

  return {
    store: stores.data[0],
    items: menuItems,
    groups: groupMap,
    fetched_at: new Date().toISOString(),
  }
}

export function useMenu() {
  async function loadMenu() {
    loading.value = true
    loadError.value = ''
    try {
      if (isDemoMode) {
        snapshot.value = demoMenu()
        return
      }
      try {
        const fresh = await fetchFromSupabase()
        snapshot.value = fresh
        await setMenuSnapshot(fresh)
      } catch (e) {
        // 抓不到就用快取(離線可點單是硬需求)
        const cached = await getMenuSnapshot()
        if (cached) {
          snapshot.value = cached
        } else {
          loadError.value = e instanceof Error ? e.message : String(e)
        }
      }
    } finally {
      loading.value = false
    }
  }

  const store = computed(() => snapshot.value?.store ?? null)
  const items = computed(() =>
    (snapshot.value?.items ?? []).filter((i) => i.is_active).sort((a, b) => a.sort_order - b.sort_order),
  )

  function groupsForItem(item: MenuItem): OptionGroup[] {
    return (snapshot.value?.groups ?? [])
      .filter((gr) => item.option_group_ids.includes(gr.id))
      .sort((a, b) => a.sort_order - b.sort_order)
  }

  return { loadMenu, loading, loadError, store, items, groupsForItem }
}
