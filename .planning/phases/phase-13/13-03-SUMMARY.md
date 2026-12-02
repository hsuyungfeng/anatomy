# Plan 13-03 Summary：聞問連鎖反應、CCMQ 9 體質雷達、BCQ 3 軸、陰陽五行與雙語整合

## 做了什麼
1. **建立 `assets/scripts/tcm-charts.js` (`TcmCharts`)**：
   - 純原生 SVG 王琦 CCMQ 9 體質雷達圖（`#tcm-ccmq-radar-svg`）。
   - 台灣 BCQ 3 軸條狀儀（`#tcm-bcq-bars-svg`）。
   - 陰陽耗能／儲能雙軌平衡儀（`#tcm-yinyang-balance-svg`）。
   - 五行五大部門互動拓樸圖（`#tcm-five-elements-svg`），支援點擊起點／終點繪製相生／相剋箭頭。
2. **擴充 `assets/scripts/app/app-tcm.js`**：
   - 實作 `renderTcmInquiryPanel`：聞問精簡十問卡片與「氣機鬱滯連鎖反應」自動偵測與一鍵帶入。
   - 實作 `renderTcmConstitutionPanel`：雙軌輸入（CCMQ-30/BCQ 現場問卷彈窗）與「臨床衛教輔助參考」免責標示。
   - 修正 `handleTcmSave` 的 `encounterId` 對應，確保 `RecordManager.getTcmRecordsByDomain()` 正確讀寫。
3. **更新 `index.html` 與 `sw.js`**：
   - 載入 `tcm-charts.js` 並升版快取至 `anatomy-v43`。

## 測試與快照驗證結果
- `python3 doc/tests/run_all.py --with-snapshot`：
  - 既有 87 項基準測試：**全數通過**。
  - Phase 13：**TCM-01～TCM-05 全部轉綠**（5 PASS）；`TCM-06` 預期紅燈（待 `13-04`）。
  - 原型方法快照比對：既有 92 個方法雜湊 **0 變動**，僅新增 7 個 `handleTcm*` / `renderTcm*` / `updateTcm*` 方法。
- `git diff` 新增行無 `console.log`。

## 第二道閘門紀錄（13-04 動工前必備）
- **狀態**：✅ **已於 2026-12-02 獲使用者「確認放行」**（核可中性衛教用語、免責聲明、Zero-PHI PNG 與 Doctor Toolbox API `ANATOMY_INIT`/`ANATOMY_SAVE` 串接規格），已放行派發 `13-04`。
