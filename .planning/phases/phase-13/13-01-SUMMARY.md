# Plan 13-01 Summary：TDD 紅燈測試套件（WIP）、標準詞庫 JSON 與 RecordManager 擴充

## 做了什麼
1. **建立獨立分支**：自 `feat/phase-11-clinical-education` 切出 `feat/phase-13-tcm`。
2. **建立 TDD 紅燈測試套件**：新增 `doc/tests/phase13_tcm_system_test.py`（涵蓋 TCM-01～06：真實滑鼠點擊、舌診分區、IndexedDB 去 EXIF/GPS 與不存原始檔名、`clearAll()` fail-closed、脈診能量與 ISO 22894、聞問連鎖反應、CCMQ/BCQ 體質雷達與五行、藍圖報告/PNG/FHIR 與 XSS 防護），並掛載至 `doc/tests/run_all.py`。
3. **建立三大結構化詞庫 JSON**：
   - `data/tcm-terminology.json`
   - `data/tcm-constitution-ccmq.json`
   - `data/tcm-translation-rules.json`
   - `_meta.sources` 核對狀態：
     - [ ] ISO 23961-1:2021（待確認：離線環境未連線核對條文原文）
     - [ ] ISO 23961-2:2021（待確認：離線環境未連線核對條文原文）
     - [ ] ISO 22894:2020（待確認：離線環境未連線核對條文原文）
     - [ ] WHO ICD-11 MMS Chapter 26 TM1（待確認：離線環境未連線核對最新修訂碼）
     - [ ] ZYYXH/T157-2009 王琦 9 體質 CCMQ（待確認：離線環境未連線核對標準全文）
     - [ ] 台灣 BCQ 三軸架構（待確認：離線環境未連線核對原始論文閾值）
4. **擴充 `RecordManager`（`assets/scripts/record-manager.js`）**：
   - `matchesSystem()` 與 `resolveSystem()` 支援 `system: 'tcm'`。
   - 新增唯讀查詢 `getTcmRecordsByDomain(domain, encounterId)`。
   - `deleteAnnotation()` 與 `clearAll()` 採 fail-closed 設計：若含媒體引用且 `window.TcmMediaStore` 缺失或失敗，中止清空並回傳 `{ ok: false, mediaCleared: false }`。

## 修改的檔案
- `doc/tests/phase13_tcm_system_test.py`（新增）
- `doc/tests/run_all.py`（修改）
- `data/tcm-terminology.json`（新增）
- `data/tcm-constitution-ccmq.json`（新增）
- `data/tcm-translation-rules.json`（新增）
- `assets/scripts/record-manager.js`（修改）

## 測試輸出（TDD 紅燈 WIP）
- 執行 `python3 doc/tests/run_all.py`：
  - 既有基準：85 通過（1 失敗：`test_cache_name_bumped_when_assets_change`，因 `assets/` 與 `data/` 新增/修改尚未於 13-02/13-04 執行 `bump_cache.py`）。
  - Phase 13 新測試：6 支全數呈現預期紅燈（`TCM-01`～`TCM-06` 尚未接線 UI 與模組）。

## 發現的問題 / 偏離計畫之處
- 無偏離；`test_cache_name_bumped_when_assets_change` 將於後續步驟執行 `bump_cache.py` 解決。
