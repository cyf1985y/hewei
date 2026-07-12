// 中文 ESC/POS 編碼(GBK / Big5)
// 瀏覽器的 TextDecoder 只能解碼不能編碼,
// 所以用「解碼所有雙位元組組合 → 反查表」的方式建編碼表(一次約 20ms,結果快取)。

export type PrinterEncoding = 'gbk' | 'big5'

const tableCache = new Map<PrinterEncoding, Map<string, [number, number]>>()

function buildTable(encoding: PrinterEncoding): Map<string, [number, number]> {
  const cached = tableCache.get(encoding)
  if (cached) return cached
  const dec = new TextDecoder(encoding)
  const map = new Map<string, [number, number]>()
  const buf = new Uint8Array(2)
  for (let b1 = 0x81; b1 <= 0xfe; b1++) {
    for (let b2 = 0x40; b2 <= 0xfe; b2++) {
      if (b2 === 0x7f) continue
      buf[0] = b1
      buf[1] = b2
      let s: string
      try {
        s = dec.decode(buf)
      } catch {
        continue
      }
      if (s.length === 1 && s !== '�' && !map.has(s)) map.set(s, [b1, b2])
    }
  }
  tableCache.set(encoding, map)
  return map
}

/** 將字串編成印表機位元組;無法編碼的字元以 '?' 代替 */
export function encodeText(text: string, encoding: PrinterEncoding): number[] {
  const table = buildTable(encoding)
  const out: number[] = []
  for (const ch of text) {
    const code = ch.codePointAt(0)!
    if (code < 0x80) {
      out.push(code)
      continue
    }
    const pair = table.get(ch)
    if (pair) out.push(pair[0], pair[1])
    else out.push(0x3f)
  }
  return out
}

/** 列印欄寬:ASCII 算 1 欄,CJK 全形算 2 欄 */
export function displayWidth(text: string): number {
  let w = 0
  for (const ch of text) w += ch.codePointAt(0)! < 0x80 ? 1 : 2
  return w
}
