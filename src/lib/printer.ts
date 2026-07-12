// Web Bluetooth 熱感印表機服務
// 列印與訂單完全解耦:訂單先成立,列印失敗只影響「重印」按鈕的出現

import { reactive } from 'vue'
import { getKV, setKV } from './db'
import type { PrinterEncoding } from './encoding'

// 常見熱感印表機 BLE service(需列入 optionalServices 才可存取)
const KNOWN_SERVICES: BluetoothServiceUUID[] = [
  0x18f0,
  0xff00,
  0xffe0,
  0xffe5,
  0xfee7,
  0xfff0,
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
]

const CHUNK_SIZE = 100
const CHUNK_DELAY_MS = 30

export const printerState = reactive({
  supported: typeof navigator !== 'undefined' && 'bluetooth' in navigator,
  connected: false,
  deviceName: '' as string,
  encoding: 'gbk' as PrinterEncoding,
})

let device: BluetoothDevice | null = null
let writeChar: BluetoothRemoteGATTCharacteristic | null = null

export async function loadPrinterSettings() {
  printerState.encoding = (await getKV<PrinterEncoding>('printer_encoding')) ?? 'gbk'
}

export async function setPrinterEncoding(enc: PrinterEncoding) {
  printerState.encoding = enc
  await setKV('printer_encoding', enc)
}

function onDisconnected() {
  printerState.connected = false
  writeChar = null
}

/** 在裝置的 GATT 裡找第一個可寫入的 characteristic */
async function findWritableChar(dev: BluetoothDevice): Promise<BluetoothRemoteGATTCharacteristic> {
  const server = dev.gatt!.connected ? dev.gatt! : await dev.gatt!.connect()
  const services = await server.getPrimaryServices()
  for (const svc of services) {
    let chars: BluetoothRemoteGATTCharacteristic[] = []
    try {
      chars = await svc.getCharacteristics()
    } catch {
      continue
    }
    for (const ch of chars) {
      if (ch.properties.write || ch.properties.writeWithoutResponse) return ch
    }
  }
  throw new Error('找不到可寫入的列印通道(characteristic)')
}

/**
 * 連線印表機。
 * 先嘗試已配對裝置靜默重連(navigator.bluetooth.getDevices,Chrome 需持久權限),
 * 失敗再跳系統選擇視窗。
 */
export async function connectPrinter(): Promise<void> {
  if (!printerState.supported) throw new Error('此瀏覽器不支援 Web Bluetooth(需 Android + Chrome)')

  if (!device) {
    // 靜默重連(若瀏覽器支援 getDevices 且先前已授權)
    try {
      const known = await (navigator.bluetooth as any).getDevices?.()
      if (known?.length) device = known[0]
    } catch {
      /* 不支援就走 requestDevice */
    }
  }
  if (!device) {
    device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: KNOWN_SERVICES,
    })
    device.addEventListener('gattserverdisconnected', onDisconnected)
  }

  writeChar = await findWritableChar(device)
  printerState.connected = true
  printerState.deviceName = device.name || '(未命名印表機)'
}

export function disconnectPrinter() {
  device?.gatt?.disconnect()
  onDisconnected()
}

/** 分段寫入(BLE 單次寫入有長度上限,印表機也需要緩衝時間) */
export async function printBytes(data: Uint8Array): Promise<void> {
  if (!writeChar || !device?.gatt?.connected) await connectPrinter()
  const ch = writeChar!
  const useNoResp = ch.properties.writeWithoutResponse
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    const chunk = data.slice(i, i + CHUNK_SIZE)
    if (useNoResp) {
      await ch.writeValueWithoutResponse(chunk)
      await new Promise((r) => setTimeout(r, CHUNK_DELAY_MS))
    } else {
      await ch.writeValue(chunk)
    }
  }
}
