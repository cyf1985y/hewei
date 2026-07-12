// 58mm 熱感收據(32 欄)ESC/POS 位元組產生
// 版式依 docs/chicken-pos-handoff.md §5.4

import { encodeText, displayWidth, type PrinterEncoding } from './encoding'
import { lineTotal, type LocalOrder } from './types'

const WIDTH = 32
const DIVIDER = '-'.repeat(WIDTH)

/** 左右對齊一行:中間補空白;左側過長時自動換行,右側靠底行 */
function padBetween(left: string, right: string): string[] {
  const rw = displayWidth(right)
  if (displayWidth(left) + rw + 1 <= WIDTH) {
    return [left + ' '.repeat(WIDTH - displayWidth(left) - rw) + right]
  }
  // 左側太長:左側自成一行(必要時截行),金額靠右另起一行
  const lines: string[] = []
  let current = ''
  for (const ch of left) {
    if (displayWidth(current + ch) > WIDTH) {
      lines.push(current)
      current = ch
    } else current += ch
  }
  if (current) lines.push(current)
  lines.push(' '.repeat(WIDTH - rw) + right)
  return lines
}

class EscPosBuilder {
  private bytes: number[] = []
  private encoding: PrinterEncoding
  constructor(encoding: PrinterEncoding) {
    this.encoding = encoding
  }

  raw(...b: number[]) {
    this.bytes.push(...b)
    return this
  }
  init() {
    return this.raw(0x1b, 0x40).raw(0x1c, 0x26) // ESC @ + FS &(中文模式)
  }
  align(mode: 'left' | 'center') {
    return this.raw(0x1b, 0x61, mode === 'center' ? 0x01 : 0x00)
  }
  bold(on: boolean) {
    return this.raw(0x1b, 0x45, on ? 0x01 : 0x00)
  }
  doubleSize(on: boolean) {
    return this.raw(0x1d, 0x21, on ? 0x11 : 0x00)
  }
  line(text = '') {
    this.bytes.push(...encodeText(text, this.encoding), 0x0a)
    return this
  }
  feed(n: number) {
    return this.raw(0x1b, 0x64, n)
  }
  cut() {
    return this.raw(0x1d, 0x56, 0x42, 0x00) // 無切刀機種會忽略
  }
  build(): Uint8Array {
    return new Uint8Array(this.bytes)
  }
}

/** 收據一律用本地流水號(叫號當下用的就是它 — handoff R3) */
export function receiptNumber(order: LocalOrder): string {
  return '#' + String(order.local_number).padStart(3, '0')
}

export function buildReceipt(
  order: LocalOrder,
  storeName: string,
  encoding: PrinterEncoding,
): Uint8Array {
  const b = new EscPosBuilder(encoding)
  const created = new Date(order.created_at)
  const p = (n: number) => String(n).padStart(2, '0')
  const dateStr = `${created.getFullYear()}-${p(created.getMonth() + 1)}-${p(created.getDate())} ${p(created.getHours())}:${p(created.getMinutes())}`

  b.init()
  b.align('center').doubleSize(true).bold(true).line(storeName).bold(false).doubleSize(false)
  b.align('left').line(DIVIDER)
  for (const l of padBetween(`單號:${receiptNumber(order)}`, dateStr)) b.line(l)
  b.line(DIVIDER)

  for (const item of order.items) {
    for (const l of padBetween(`${item.item_name} x${item.qty}`, String(lineTotal(item)))) b.line(l)
    const optText = item.selected_options
      .map((o) => (o.delta ? `${o.option}+${o.delta}` : o.option))
      .join('/')
    if (optText) b.line(`  ${optText}`)
    if (item.note) b.line(`  ※${item.note}`)
  }

  b.line(DIVIDER)
  b.bold(true)
  for (const l of padBetween('合計', String(order.total))) b.line(l)
  b.bold(false)
  if (order.note) b.line(`備註:${order.note}`)
  b.line(DIVIDER)
  b.align('center').line('謝謝光臨')
  b.feed(4).cut()
  return b.build()
}
