<script setup lang="ts">
// 點單主畫面:單人模式的全流程都在這一頁完成
import { onMounted, onUnmounted, ref } from 'vue'
import MenuGrid from '../components/MenuGrid.vue'
import ItemOptionsModal from '../components/ItemOptionsModal.vue'
import CartPanel from '../components/CartPanel.vue'
import CheckoutModal from '../components/CheckoutModal.vue'
import RecentOrdersSheet from '../components/RecentOrdersSheet.vue'
import { useMenu } from '../composables/useMenu'
import { useCart } from '../composables/useCart'
import { useOrders } from '../composables/useOrders'
import { unsyncedCount } from '../lib/sync'
import { connectPrinter, printerState } from '../lib/printer'
import { isDemoMode } from '../lib/supabase'
import { receiptNumber } from '../lib/receipt'
import type { CartLine, LocalOrder, MenuItem } from '../lib/types'

const { loadMenu, loading, loadError, store, items, groupsForItem } = useMenu()
const cart = useCart()
const { submitOrder, printOrder } = useOrders()

const pickedItem = ref<MenuItem | null>(null)
const showCart = ref(false)
const showCheckout = ref(false)
const showRecent = ref(false)
const online = ref(navigator.onLine)

// 建單結果(含列印狀態;列印與訂單解耦,失敗只影響重印按鈕)
const resultOrder = ref<LocalOrder | null>(null)
const printStatus = ref<'printing' | 'ok' | 'failed'>('printing')
const printError = ref('')

function onPick(item: MenuItem) {
  pickedItem.value = item
}

function onLineConfirmed(line: CartLine) {
  cart.addLine(line)
  pickedItem.value = null
}

async function tryPrint(order: LocalOrder) {
  printStatus.value = 'printing'
  printError.value = ''
  try {
    await printOrder(order, store.value?.name ?? '')
    printStatus.value = 'ok'
  } catch (e) {
    printStatus.value = 'failed'
    printError.value = e instanceof Error ? e.message : String(e)
  }
}

async function onCheckoutConfirm() {
  if (!store.value) return
  const order = await submitOrder(
    store.value.id,
    cart.lines.value,
    cart.total.value,
    cart.orderNote.value.trim(),
  )
  cart.clear()
  showCheckout.value = false
  showCart.value = false
  resultOrder.value = order
  void tryPrint(order)
}

async function onConnectPrinter() {
  try {
    await connectPrinter()
  } catch (e) {
    alert(e instanceof Error ? e.message : String(e))
  }
}

// Screen Wake Lock:點單中保持螢幕常亮
let wakeLock: WakeLockSentinel | null = null
async function acquireWakeLock() {
  try {
    wakeLock = (await navigator.wakeLock?.request('screen')) ?? null
  } catch {
    /* 不支援或被拒,不影響功能 */
  }
}
function onVisibility() {
  if (document.visibilityState === 'visible') void acquireWakeLock()
}
const setOnline = () => (online.value = true)
const setOffline = () => (online.value = false)

onMounted(() => {
  void loadMenu()
  void acquireWakeLock()
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('online', setOnline)
  window.addEventListener('offline', setOffline)
})
onUnmounted(() => {
  wakeLock?.release()
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('online', setOnline)
  window.removeEventListener('offline', setOffline)
})
</script>

<template>
  <div class="page">
    <header>
      <h1>{{ store?.name ?? '雞排攤 POS' }}</h1>
      <button class="secondary icon" data-testid="btn-recent" @click="showRecent = true">📋</button>
      <button
        class="secondary icon"
        data-testid="btn-printer"
        :class="{ 'printer-on': printerState.connected }"
        @click="onConnectPrinter"
      >
        🖨️
      </button>
    </header>

    <div v-if="isDemoMode" class="banner demo">示範模式:尚未設定 Supabase(.env),訂單只存在本機</div>
    <div v-if="!online" class="banner offline">📡 離線中 — 可繼續點單,恢復連線後自動補送</div>
    <div v-if="unsyncedCount > 0" class="banner unsynced" data-testid="unsynced-banner">
      ⚠ {{ unsyncedCount }} 筆訂單未同步
    </div>

    <p v-if="loading" class="center-msg">菜單載入中…</p>
    <p v-else-if="loadError" class="center-msg error">菜單載入失敗:{{ loadError }}</p>
    <MenuGrid v-else :items="items" @pick="onPick" />

    <!-- 底部購物車列 -->
    <div v-if="cart.itemCount.value > 0" class="cart-bar" data-testid="cart-bar" @click="showCart = true">
      <span class="count">{{ cart.itemCount.value }}</span>
      <span>購物車</span>
      <b>${{ cart.total.value }}</b>
    </div>

    <ItemOptionsModal
      v-if="pickedItem"
      :item="pickedItem"
      :groups="groupsForItem(pickedItem)"
      @confirm="onLineConfirmed"
      @close="pickedItem = null"
    />

    <CartPanel v-if="showCart" @close="showCart = false" @checkout="showCheckout = true" />

    <CheckoutModal
      v-if="showCheckout"
      :total="cart.total.value"
      @confirm="onCheckoutConfirm"
      @close="showCheckout = false"
    />

    <!-- 建單結果 + 列印狀態 -->
    <div v-if="resultOrder" class="sheet-backdrop">
      <div class="sheet result" data-testid="order-result">
        <div class="order-no">{{ receiptNumber(resultOrder) }}</div>
        <div class="order-total">${{ resultOrder.total }}</div>
        <div v-if="printStatus === 'printing'" class="print-status">🖨️ 列印中…</div>
        <div v-else-if="printStatus === 'ok'" class="print-status ok">✓ 已列印</div>
        <div v-else class="print-status failed">
          ✗ 列印失敗(訂單已成立)
          <div class="print-err">{{ printError }}</div>
        </div>
        <div class="result-actions">
          <button v-if="printStatus === 'failed'" class="secondary" @click="tryPrint(resultOrder!)">
            🖨️ 重印
          </button>
          <button data-testid="btn-next-order" @click="resultOrder = null">下一單</button>
        </div>
      </div>
    </div>

    <RecentOrdersSheet v-if="showRecent" :store-name="store?.name ?? ''" @close="showRecent = false" />
  </div>
</template>

<style scoped>
.page {
  padding-bottom: 96px;
  min-height: 100vh;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: var(--brand);
  color: #fff;
  position: sticky;
  top: 0;
  z-index: 10;
}
header h1 {
  font-size: 1.2rem;
  margin: 0;
  flex: 1;
}
.icon {
  padding: 8px 12px;
  font-size: 1.2rem;
}
.printer-on {
  outline: 3px solid #4ade80;
}
.banner {
  padding: 10px 16px;
  font-size: 1rem;
  text-align: center;
}
.banner.demo {
  background: #e0e7ff;
  color: #3730a3;
}
.banner.offline {
  background: #fee2e2;
  color: var(--danger);
  font-weight: bold;
}
.banner.unsynced {
  background: var(--warn-bg);
  color: #92400e;
  font-weight: bold;
}
.center-msg {
  text-align: center;
  padding: 40px 16px;
  color: var(--muted);
}
.center-msg.error {
  color: var(--danger);
}
.cart-bar {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(12px + env(safe-area-inset-bottom));
  background: var(--brand);
  color: #fff;
  border-radius: 16px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 1.25rem;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  z-index: 30;
}
.cart-bar .count {
  background: #fff;
  color: var(--brand);
  border-radius: 99px;
  min-width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}
.cart-bar b {
  margin-left: auto;
  font-size: 1.4rem;
}
.result {
  text-align: center;
}
.order-no {
  font-size: 3rem;
  font-weight: bold;
}
.order-total {
  font-size: 1.6rem;
  color: var(--brand);
  margin-bottom: 12px;
}
.print-status {
  font-size: 1.2rem;
  margin: 12px 0;
}
.print-status.ok {
  color: var(--ok);
}
.print-status.failed {
  color: var(--danger);
}
.print-err {
  font-size: 0.9rem;
  color: var(--muted);
  margin-top: 4px;
}
.result-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 8px;
}
.result-actions button {
  font-size: 1.25rem;
  min-width: 140px;
}
</style>
