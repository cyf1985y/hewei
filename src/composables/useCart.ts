// 購物車:同品項同客製同備註自動合併行
import { ref, computed } from 'vue'
import { lineTotal, type CartLine } from '../lib/types'

const lines = ref<CartLine[]>([])
const orderNote = ref('')

function sameLine(a: CartLine, b: CartLine): boolean {
  return (
    a.menu_item_id === b.menu_item_id &&
    a.note === b.note &&
    JSON.stringify(a.selected_options) === JSON.stringify(b.selected_options)
  )
}

export function useCart() {
  function addLine(line: CartLine) {
    const existing = lines.value.find((l) => sameLine(l, line))
    if (existing) existing.qty += line.qty
    else lines.value.push(line)
  }

  function changeQty(index: number, delta: number) {
    const line = lines.value[index]
    if (!line) return
    line.qty += delta
    if (line.qty <= 0) lines.value.splice(index, 1)
  }

  function removeLine(index: number) {
    lines.value.splice(index, 1)
  }

  function clear() {
    lines.value = []
    orderNote.value = ''
  }

  const total = computed(() => lines.value.reduce((s, l) => s + lineTotal(l), 0))
  const itemCount = computed(() => lines.value.reduce((s, l) => s + l.qty, 0))

  return { lines, orderNote, addLine, changeQty, removeLine, clear, total, itemCount }
}
