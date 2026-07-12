<script setup lang="ts">
// 當日本地訂單:同步狀態 + 重印(M2 才做完整訂單管理,這裡只涵蓋 M1 的重印需求)
import { onMounted } from 'vue'
import { useOrders } from '../composables/useOrders'
import { lineTotal, type LocalOrder } from '../lib/types'
import { receiptNumber } from '../lib/receipt'

const props = defineProps<{ storeName: string }>()
const emit = defineEmits<{ close: [] }>()
const { recentOrders, refreshRecent, printOrder } = useOrders()

onMounted(refreshRecent)

const printingId = new Set<string>()
async function reprint(order: LocalOrder) {
  try {
    await printOrder(order, props.storeName)
  } catch (e) {
    alert('列印失敗:' + (e instanceof Error ? e.message : e))
  }
}

function timeOf(order: LocalOrder): string {
  return new Date(order.created_at).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
}

function summary(order: LocalOrder): string {
  return order.items.map((i) => `${i.item_name}x${i.qty}`).join('、')
}

void printingId // 保留給未來列印中狀態
void lineTotal
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet">
      <h2>今日訂單(本機)</h2>
      <p v-if="!recentOrders.length" class="empty">今天還沒有訂單</p>

      <div v-for="order in recentOrders" :key="order.id" class="order">
        <div class="row">
          <b>{{ receiptNumber(order) }}</b>
          <span class="time">{{ timeOf(order) }}</span>
          <span class="sync" :class="order.sync_status">
            {{ order.sync_status === 'synced' ? '✓ 已同步' : '⚠ 未同步' }}
          </span>
          <span class="total">${{ order.total }}</span>
        </div>
        <div class="summary">{{ summary(order) }}</div>
        <div v-if="order.sync_error" class="err">同步錯誤:{{ order.sync_error }}</div>
        <button class="secondary reprint" @click="reprint(order)">🖨️ 重印</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.empty {
  color: var(--muted);
  text-align: center;
  padding: 24px 0;
}
.order {
  border-bottom: 1px solid var(--border);
  padding: 12px 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
}
.time {
  color: var(--muted);
}
.sync.synced {
  color: var(--ok);
}
.sync.pending,
.sync.error {
  color: var(--danger);
  font-weight: bold;
}
.total {
  margin-left: auto;
  font-weight: bold;
  color: var(--brand);
}
.summary {
  color: var(--muted);
  margin: 4px 0 8px;
}
.err {
  color: var(--danger);
  font-size: 0.9rem;
  margin-bottom: 6px;
}
.reprint {
  padding: 8px 16px;
  font-size: 1rem;
}
</style>
