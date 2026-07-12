<script setup lang="ts">
import type { MenuItem } from '../lib/types'

defineProps<{ items: MenuItem[] }>()
const emit = defineEmits<{ pick: [item: MenuItem] }>()
</script>

<template>
  <div class="grid">
    <button
      v-for="item in items"
      :key="item.id"
      class="item"
      :class="{ soldout: item.is_sold_out }"
      :disabled="item.is_sold_out"
      @click="emit('pick', item)"
    >
      <span class="name">{{ item.name }}</span>
      <span class="price">${{ item.price }}</span>
      <span v-if="item.is_sold_out" class="soldout-tag">售完</span>
    </button>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
  padding: 12px;
}
.item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-height: 96px;
  justify-content: center;
  background: var(--card);
  color: var(--text);
  border: 2px solid var(--border);
  font-size: 1.25rem;
}
.item:active {
  background: var(--warn-bg);
  border-color: var(--brand);
}
.item .price {
  color: var(--brand);
  font-weight: bold;
}
.item.soldout {
  background: #f5f5f4;
  color: #a8a29e;
}
.item.soldout .price {
  color: #a8a29e;
}
.soldout-tag {
  position: absolute;
  top: 8px;
  right: 8px;
  background: var(--danger);
  color: #fff;
  font-size: 0.8rem;
  padding: 2px 8px;
  border-radius: 99px;
}
</style>
