# 雞排攤 POS — Claude Code 開工提示詞

> 使用方式:把 `chicken-pos-handoff.md` 放到專案根目錄,然後在 Claude Code 貼上以下提示詞。

---

## 開工提示詞(M0 + M1)

```
請先完整閱讀專案根目錄的 chicken-pos-handoff.md,這是本專案的唯一規格來源。
讀完後,依照以下規則執行:

## 你的任務
按照 handoff 文件的 milestone 順序開發,目前目標是完成 M0(技術驗證 spike)與 M1(點單閉環)。

## 執行規則
1. M0 是硬性關卡:先建立兩個獨立的 spike:
   - spike/ble-print:Web Bluetooth 連線熱感印表機,印出含中文、粗體、切紙指令的測試收據。
     印表機是 Xprinter 系列(BLE),請先寫 GATT service/characteristic 掃描工具,
     讓我在實機上跑出結果貼回給你,再據此實作列印。
   - spike/realtime-sync:Supabase realtime 最小驗證,兩個分頁 A 建單 B 即時顯示。
   兩個 spike 我實測通過之前,不要開始寫 M1 的業務邏輯。

2. 專案初始化:
   - Vue 3 + Vite + PWA(vite-plugin-pwa),TypeScript
   - Supabase JS client,環境變數走 .env(.env 加入 .gitignore,提供 .env.example)
   - 絕對不要把任何金鑰、連線字串寫進 code 或 commit 進 git

3. 資料庫:
   - 依 handoff 第 4 節建立 Supabase schema,以 SQL migration 檔形式輸出
     (supabase/migrations/),不要只給我貼指令
   - RLS 先做最簡單的 authenticated 全通過,但每張表都要帶 store_id

4. 開發紀律:
   - 每完成一個 milestone 的 checklist 項目就停下來,告訴我做了什麼、
     怎麼驗證、然後等我確認再繼續
   - 遇到 handoff 文件沒定義的決策點,停下來問我,不要自行假設
   - 離線佇列(IndexedDB)是 M1 核心,不是加分項,不要簡化跳過

5. 驗收標準(M1 完成的定義):
   - 手機瀏覽器:點品項 → 選客製 → 購物車 → 找零計算 → 建單
   - 斷網狀態下重複上述流程,訂單進本地佇列並顯示未同步警示,
     恢復網路後自動補送
   - 建單後可觸發 BLE 列印(用 M0 spike 驗證過的實作)且列印失敗可重印

現在開始:先列出你讀完 handoff 後的理解摘要(10 行以內)與 M0 的執行計畫,
等我確認後再動手。
```

---

## 後續 milestone 提示詞(M1 驗收通過後使用)

```
M1 已驗收通過。請依 chicken-pos-handoff.md 繼續 M2(KDS 與訂單管理):
- 訂單列表:手機可切換視圖 / 平板以 ?mode=kds 進入鎖定 KDS 視圖
- 點完成、作廢流程(需選原因 + 二次確認)、realtime 同步
- Wake Lock 常亮、平板斷線明顯標示、重連後全量刷新當日訂單
同樣規則:每項 checklist 完成即停下回報,未定義的決策點先問我。
```

```
M2 已驗收通過。請依 chicken-pos-handoff.md 繼續 M3(後台):
- 菜單管理:品項/價格/排序/售完開關/選項群組 CRUD
- 日結報表:總營業額(排除 voided)、訂單數、品項銷量排行
- 歷史訂單查詢:依日期/單號查明細
介面走簡單實用即可,老闆會用手機瀏覽器操作。
```
