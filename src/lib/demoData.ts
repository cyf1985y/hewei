// 示範模式菜單(未設定 Supabase .env 時使用)
// 內容對齊 supabase/seed.sql,方便開發與試操作

import type { MenuSnapshot } from './types'

export const DEMO_STORE_ID = '00000000-0000-0000-0000-000000000001'

const g = (n: number) => `10000000-0000-0000-0000-00000000000${n}`
const m = (n: number) => `20000000-0000-0000-0000-00000000000${n}`

export function demoMenu(): MenuSnapshot {
  return {
    store: { id: DEMO_STORE_ID, name: '好吃雞排' },
    groups: [
      {
        id: g(1),
        name: '辣度',
        sort_order: 1,
        options: [
          { id: 'o11', name: '不辣', price_delta: 0, sort_order: 1 },
          { id: 'o12', name: '小辣', price_delta: 0, sort_order: 2 },
          { id: 'o13', name: '中辣', price_delta: 0, sort_order: 3 },
          { id: 'o14', name: '大辣', price_delta: 0, sort_order: 4 },
        ],
      },
      {
        id: g(2),
        name: '切法',
        sort_order: 2,
        options: [
          { id: 'o21', name: '不切', price_delta: 0, sort_order: 1 },
          { id: 'o22', name: '切', price_delta: 0, sort_order: 2 },
        ],
      },
      {
        id: g(3),
        name: '份量',
        sort_order: 3,
        options: [
          { id: 'o31', name: '正常', price_delta: 0, sort_order: 1 },
          { id: 'o32', name: '加大', price_delta: 10, sort_order: 2 },
        ],
      },
    ],
    items: [
      { id: m(1), name: '雞排', price: 90, is_sold_out: false, is_active: true, sort_order: 1, option_group_ids: [g(1), g(2), g(3)] },
      { id: m(2), name: '甜不辣', price: 35, is_sold_out: false, is_active: true, sort_order: 2, option_group_ids: [g(1), g(3)] },
      { id: m(3), name: '薯條', price: 40, is_sold_out: false, is_active: true, sort_order: 3, option_group_ids: [g(3)] },
      { id: m(4), name: '雞塊', price: 50, is_sold_out: false, is_active: true, sort_order: 4, option_group_ids: [g(1)] },
      { id: m(5), name: '魷魚', price: 80, is_sold_out: false, is_active: true, sort_order: 5, option_group_ids: [g(1), g(2)] },
      { id: m(6), name: '四季豆', price: 45, is_sold_out: true, is_active: true, sort_order: 6, option_group_ids: [g(1)] },
    ],
    fetched_at: new Date().toISOString(),
  }
}
