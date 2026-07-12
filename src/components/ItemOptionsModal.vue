<script setup lang="ts">
// 點品項後的客製彈窗:選項群組(單選)+ 數量 + 單品備註
import { ref, computed } from 'vue'
import type { CartLine, MenuItem, Option, OptionGroup } from '../lib/types'

const props = defineProps<{ item: MenuItem; groups: OptionGroup[] }>()
const emit = defineEmits<{ confirm: [line: CartLine]; close: [] }>()

// 每群組預設選第一個(操作最少步驟即可成單)
const selected = ref<Record<string, Option>>(
  Object.fromEntries(props.groups.filter((g) => g.options.length).map((g) => [g.id, g.options[0]])),
)
const qty = ref(1)
const note = ref('')

const unitWithOptions = computed(
  () => props.item.price + Object.values(selected.value).reduce((s, o) => s + o.price_delta, 0),
)
const subtotal = computed(() => unitWithOptions.value * qty.value)

function confirm() {
  emit('confirm', {
    menu_item_id: props.item.id,
    item_name: props.item.name,
    unit_price: props.item.price,
    qty: qty.value,
    selected_options: props.groups
      .filter((g) => selected.value[g.id])
      .map((g) => ({
        group: g.name,
        option: selected.value[g.id].name,
        delta: selected.value[g.id].price_delta,
      })),
    note: note.value.trim(),
  })
}
</script>

<template>
  <div class="sheet-backdrop" @click.self="emit('close')">
    <div class="sheet">
      <h2>{{ item.name }} <span class="price">${{ item.price }}</span></h2>

      <div v-for="group in groups" :key="group.id" class="group">
        <div class="group-name">{{ group.name }}</div>
        <div class="options">
          <button
            v-for="opt in group.options"
            :key="opt.id"
            class="opt"
            :class="{ active: selected[group.id]?.id === opt.id }"
            @click="selected[group.id] = opt"
          >
            {{ opt.name }}<template v-if="opt.price_delta"> +{{ opt.price_delta }}</template>
          </button>
        </div>
      </div>

      <div class="group">
        <div class="group-name">數量</div>
        <div class="qty-row">
          <button class="secondary qty-btn" @click="qty = Math.max(1, qty - 1)">−</button>
          <span class="qty">{{ qty }}</span>
          <button class="secondary qty-btn" @click="qty++">＋</button>
        </div>
      </div>

      <div class="group">
        <input v-model="note" placeholder="單品備註(選填,例:醬多)" />
      </div>

      <div class="actions">
        <button class="secondary" @click="emit('close')">取消</button>
        <button class="confirm" @click="confirm">加入 ${{ subtotal }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.price {
  color: var(--brand);
}
.group {
  margin-bottom: 16px;
}
.group-name {
  font-weight: bold;
  margin-bottom: 8px;
}
.options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.opt {
  background: var(--card);
  color: var(--text);
  border: 2px solid var(--border);
  font-size: 1.05rem;
  padding: 12px 16px;
}
.opt.active {
  border-color: var(--brand);
  background: var(--warn-bg);
  font-weight: bold;
}
.qty-row {
  display: flex;
  align-items: center;
  gap: 20px;
}
.qty-btn {
  font-size: 1.5rem;
  width: 64px;
}
.qty {
  font-size: 1.5rem;
  font-weight: bold;
  min-width: 40px;
  text-align: center;
}
.actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}
.actions .confirm {
  flex: 1;
  font-size: 1.25rem;
}
</style>
