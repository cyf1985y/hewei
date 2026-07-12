<script setup lang="ts">
// 結帳:總額 + 找零計算器(常用面額快捷鍵),確認後建單
// 找零只是輔助計算,不輸入收款也能直接確認
import { ref, computed } from 'vue'

const props = defineProps<{ total: number }>()
const emit = defineEmits<{ confirm: []; close: [] }>()

const received = ref<number | null>(null)
const change = computed(() =>
  received.value == null ? null : received.value - props.total,
)

function quick(amount: number) {
  received.value = amount
}
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet">
      <h2>結帳</h2>
      <div class="total-row">
        應收 <b>${{ total }}</b>
      </div>

      <div class="calc">
        <input
          :value="received ?? ''"
          type="number"
          inputmode="numeric"
          placeholder="收多少?(選填)"
          @input="received = ($event.target as HTMLInputElement).value === '' ? null : Number(($event.target as HTMLInputElement).value)"
        />
        <div class="quick">
          <button class="secondary" @click="quick(total)">剛好</button>
          <button class="secondary" @click="quick(100)">100</button>
          <button class="secondary" @click="quick(500)">500</button>
          <button class="secondary" @click="quick(1000)">1000</button>
        </div>
        <div v-if="change !== null" class="change" :class="{ short: change < 0 }">
          <template v-if="change >= 0">找零 <b>${{ change }}</b></template>
          <template v-else>還差 <b>${{ -change }}</b></template>
        </div>
      </div>

      <div class="actions">
        <button class="secondary" @click="emit('close')">返回</button>
        <button class="confirm" @click="emit('confirm')">確認建單</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.total-row {
  font-size: 1.4rem;
  margin-bottom: 16px;
}
.total-row b {
  color: var(--brand);
  font-size: 1.8rem;
}
.calc input {
  font-size: 1.4rem;
  text-align: center;
}
.quick {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.quick button {
  flex: 1;
  font-size: 1.15rem;
}
.change {
  margin-top: 14px;
  font-size: 1.5rem;
  text-align: center;
  color: var(--ok);
}
.change.short {
  color: var(--danger);
}
.change b {
  font-size: 2rem;
}
.actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}
.actions .confirm {
  flex: 1;
  font-size: 1.3rem;
}
</style>
