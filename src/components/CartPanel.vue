<script setup lang="ts">
// 購物車面板:改數量、移除、整單備註、進結帳
import { useCart } from '../composables/useCart'
import { lineTotal } from '../lib/types'

const emit = defineEmits<{ close: []; checkout: [] }>()
const { lines, orderNote, changeQty, removeLine, total } = useCart()

function optionText(index: number): string {
  const l = lines.value[index]
  return l.selected_options.map((o) => (o.delta ? `${o.option}+${o.delta}` : o.option)).join('/')
}
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet">
      <h2>購物車</h2>

      <p v-if="!lines.length" class="empty">還沒點東西</p>

      <div v-for="(line, i) in lines" :key="i" class="line">
        <div class="line-main">
          <div>
            <div class="line-name">{{ line.item_name }}</div>
            <div class="line-opts">
              {{ optionText(i) }}<template v-if="line.note"> ※{{ line.note }}</template>
            </div>
          </div>
          <div class="line-total">${{ lineTotal(line) }}</div>
        </div>
        <div class="line-actions">
          <button class="secondary small" @click="changeQty(i, -1)">−</button>
          <span class="qty">{{ line.qty }}</span>
          <button class="secondary small" @click="changeQty(i, 1)">＋</button>
          <button class="danger small remove" @click="removeLine(i)">移除</button>
        </div>
      </div>

      <input v-model="orderNote" class="order-note" placeholder="整單備註(選填)" />

      <div class="footer">
        <div class="total">合計 <b>${{ total }}</b></div>
        <button class="checkout" :disabled="!lines.length" @click="emit('checkout')">結帳</button>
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
.line {
  border-bottom: 1px solid var(--border);
  padding: 12px 0;
}
.line-main {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.line-name {
  font-size: 1.15rem;
  font-weight: bold;
}
.line-opts {
  color: var(--muted);
  font-size: 0.95rem;
}
.line-total {
  font-weight: bold;
  color: var(--brand);
  font-size: 1.15rem;
}
.line-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}
.small {
  padding: 8px 16px;
  font-size: 1.1rem;
}
.qty {
  font-weight: bold;
  min-width: 28px;
  text-align: center;
  font-size: 1.15rem;
}
.remove {
  margin-left: auto;
  font-size: 0.95rem;
}
.order-note {
  margin-top: 12px;
}
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  gap: 16px;
}
.total {
  font-size: 1.3rem;
}
.total b {
  color: var(--brand);
}
.checkout {
  flex: 1;
  font-size: 1.3rem;
}
</style>
