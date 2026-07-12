# 🍗 雞排攤 POS

手機點單 + 平板看單(KDS)+ 藍牙熱感列印的 PWA。純現金、免發票、離線可用。
規格來源:[`docs/chicken-pos-handoff.md`](docs/chicken-pos-handoff.md)

## 目前進度

| Milestone | 狀態 |
|---|---|
| M0 技術驗證 spike | ✅ 程式完成,**待實機驗證**(見下方「M0 實機驗證」) |
| M1 點單閉環 | ✅ 程式完成 + 自動化測試通過,待實機驗收 |
| M2 KDS 與訂單管理 | ⬜ M1 驗收後開工 |
| M3 後台 | ⬜ |
| M4 實戰上線 | ⬜ |

## 技術棧

Vue 3 + Vite + TypeScript + PWA(vite-plugin-pwa)/ Supabase(Postgres + Realtime + Auth)/ IndexedDB 離線佇列 / Web Bluetooth(ESC/POS)

```
├── docs/                        # 規格文件(handoff)
├── supabase/
│   ├── migrations/0001_init.sql # 完整 schema + RLS + 建單 RPC
│   └── seed.sql                 # 測試菜單(正式上線不要跑)
├── public/spikes/
│   ├── ble-print/               # M0:BLE 列印驗證 + GATT 掃描工具
│   └── realtime-sync/           # M0:realtime 兩分頁同步驗證
└── src/                         # 主 PWA(M1 點單閉環)
```

## 接手步驟(第一次設定)

### 1. 建 Supabase 專案
1. 到 [supabase.com](https://supabase.com) 建免費專案(區域選 Tokyo/Singapore 較近)
2. SQL Editor 貼上執行 `supabase/migrations/0001_init.sql`
3. 再執行 `supabase/seed.sql`(測試菜單)
4. Authentication → Users → **Add user**,建立店家共用帳號(email + 密碼),勾 Auto Confirm
5. Project Settings → API,記下 `URL` 與 `anon public` key

### 2. 設定環境變數
```bash
cp .env.example .env   # 填入上一步的 URL 與 anon key
```
`.env` 已在 `.gitignore`,**絕不要 commit**。

### 3. 部署(需要 HTTPS 才能用藍牙與 PWA)
推薦 [Vercel](https://vercel.com):Import 這個 GitHub repo → Framework 選 Vite → 在
Environment Variables 填 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY` → Deploy。

本機開發:
```bash
npm install
npm run dev        # 沒有 .env 時會進「示範模式」:內建菜單、跳過登入、訂單只存本機
```

## M0 實機驗證(硬關卡,上線前必過)

### Spike A:BLE 列印(`https://你的網址/spikes/ble-print/`)
用 **Android 手機的 Chrome** 開啟(iOS 不支援 Web Bluetooth):
1. 印表機開機,按「連線並掃描印表機」選擇裝置
2. 按「複製報告」,**把整份 GATT 報告貼回給開發者**
3. 按「印測試收據」,確認:有出紙/中文正確(亂碼就切換 GBK↔Big5 再試)/店名有粗體放大/是否切紙

### Spike B:Realtime(`https://你的網址/spikes/realtime-sync/`)
開兩個分頁,都填 Supabase 資訊並登入,A 分頁建單 → B 分頁一秒內出現即通過。

## M1 驗收清單(對照 handoff)

- [x] 點品項 → 客製選項 → 購物車 → 找零計算 → 建單
- [x] 斷網照常點單,訂單進本地佇列 + 「未同步」警示,恢復網路自動補送
- [x] 建單後觸發 BLE 列印,列印失敗可重印(訂單與列印解耦)
- [x] 菜單快取 IndexedDB,離線可點單
- [x] 收據用本地流水號;server 同步後另存正式號(handoff R3)

自動化驗證:32 項 e2e 測試(Playwright,含斷網情境與 mock Supabase 同步路徑)全數通過。
BLE 列印與真實 realtime 需實機驗證。

## 日常操作(給老闆)

- 手機開網址 → Chrome 選單「加到主畫面」變成 App
- 第一次登入共用帳號後會保持登入
- 右上 🖨️ 連印表機(綠框 = 已連線)
- 右上 📋 看今日訂單、重印收據
- 畫面出現「⚠ N 筆未同步」= 訂單還在手機裡沒上傳,恢復網路會自動補送,**不影響繼續點單**
