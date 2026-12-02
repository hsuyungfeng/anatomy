# Change: 新增高額自費中醫結構化病歷與健康藍圖系統（TCM System）

## Why
高端自費中醫門診（涵蓋全方位健康管理與抗衰調理、睡眠與自律神經調理、體重與代謝管理、備孕與婦科調理）對診斷精準度、視覺化溝通與多期追蹤有極高期待。現有 `anatomy` 系統已支援牙齒、眼睛、身體與臉部（醫美／外科）四大西醫解剖系統，但尚無對應中醫「望聞問切四診」與「陰陽五行／體質辨識」的結構化病歷模組。

透過在現有純靜態 PWA 架構下新增第五大系統——**中醫系統（`system: 'tcm'`）**，並對齊國際標準（ICD-11 Chapter 26 TM1、ISO 23961-1/2:2021、ISO 22894:2020）與台灣標準（HL7 FHIR TWCM IG、王琦 CCMQ ZYYXH/T157-2009、台灣 BCQ 體質問卷），醫師可在 30 秒內完成結構化四診建檔並輸出專業 SOAP／FHIR，同時透過「衛教模式」與「三段式健康藍圖報告」將抽象中醫理論轉譯為溫和易懂的個人化衛教藍圖（所有自動化判讀均標示為「臨床輔助參考」，不取代中醫師專業診斷）。

## What Changes
- **ADDED** 第五大主系統頁籤「🌿 中醫系統（`data-system="tcm"`）」與 5 個子分頁（於獨立分支 `feat/phase-13-tcm` 開發，起點為 `feat/phase-11-clinical-education`）：
  1. `tongue`：舌診互動分區 SVG 圖譜（舌尖／舌中／舌邊／舌根／舌下絡脈）＋ ISO 23961-1 詞彙 ＋ IndexedDB 初診／複診照片滑桿對比（Canvas 重繪剝除 EXIF/GPS、不存原始檔名、支援級聯刪除與孤兒 GC）。
  2. `pulse`：脈診左右手寸關尺三部九候 SVG ＋ 1–5 格能量柱狀圖 ＋ 可展開 ISO 23961-2 八要素與 ISO 22894 脈診儀 JSON 匯入槽位。
  3. `inquiry`：聞診與問診精簡十問結構化卡片 ＋ 跨系統症狀連鎖反應（Symptom Chain）自動提示。
  4. `constitution`：王琦 9 體質（CCMQ-30）雷達圖 ＋ 台灣 BCQ（陽虛／陰虛／痰瘀）3 軸雙軌輸入（醫師滑桿／四診推估 ＋ 現場問卷彈窗）、陰陽耗能／儲能雙軌平衡儀、五行五大部門生剋互動拓樸圖。
  5. `blueprint`：溫和現代白話轉譯引擎 ＋ 三段式 A4 精緻列印／PDF 報告 ＋ 單頁重點 PNG 衛教圖卡（Zero PHI、中性合規醫療衛教語氣，不含醫療廣告宣稱），支援診所名稱／醫師落款與專業小標籤開關。
- **ADDED** 四大自費專科預設範本（全方位健管與抗衰調理、睡眠與自律神經調理、體重與代謝管理、備孕與婦科調理），包含快捷證候 Presets、現代白話轉譯詞庫、飲食紅綠燈清單與穴位保養建議。
- **ADDED** `TcmMediaStore`（IndexedDB `anatomy-tcm-media`）將舌象照片與 `localStorage['medicalRecords']` 解耦，避免撐爆 5MB 配額並符合醫療影像 PHI 防護與級聯清除規範。
- **MODIFIED** `RecordManager`、`ClinicalBridge`、`index.html`、`sw.js`（快取升版）與 `APIconnect.md`，完整相容既有 `teeth`、`eye`、`body`、`face` 四大系統與 `DoctorConsultation` iframe 雙向通訊。

## Shared Interface & Schema Impact List（依 `Desktop/AGENTS.md` §1 須經使用者確認）
1. **`RecordManager`（`assets/scripts/record-manager.js`）**：
   - 擴充 `matchesSystem()`、`resolveSystem()` 辨識 `system: 'tcm'`。
   - 新增唯讀查詢 `getTcmRecordsByDomain(domain, encounterId)`。
   - 擴充 `clearAll()` 與單筆刪除路徑，級聯呼叫 `TcmMediaStore` 刪除無引用之舌象照片並執行孤兒 GC；`backupAllData()` 維持僅備份結構化 JSON（不含原始影像二進位）。
2. **資料 Schema 升級（Annotation v2.1 → v2.2，向後相容）**：
   - 新增 `system: 'tcm'`、`tcmDomain`、`visitStage`、`caseGroupId`（跨訪次匿名個案碼）及各領域結構化欄位；既有 `teeth` / `eye` / `body` / `face` 紀錄零變動。
3. **跨系統通訊協定（`assets/scripts/clinical-bridge.js` & `APIconnect.md`）**：
   - `ANATOMY_READY.payload.capabilities` 新增 `"tcm"`, `"tcm-blueprint-report"`。
   - `ANATOMY_INIT` 支援選配 `caseGroupId` 注入（去識別化跨訪次碼）。
   - `ANATOMY_SAVE` 支援中醫 SOAP 輸出與藍圖 PNG 快照。
   - URL Query `system` 支援 `tcm`。

- **使用者確認狀態**：✅ 已於 2026-12-02 獲使用者確認（並明確將透過 API 與 Doctor Toolbox 對接 `caseGroupId`／`ANATOMY_INIT`／`ANATOMY_SAVE`）；放行 `13-01`～`13-03` 實作，`13-04` 前再做衛教文案與合規最終確認。

## Impact
- **Affected specs**: `tcm-record-system`（新增）
- **Affected code**:
  - 新增：`data/tcm-terminology.json`, `data/tcm-constitution-ccmq.json`, `data/tcm-translation-rules.json`
  - 新增：`assets/scripts/tcm-media-store.js`, `assets/scripts/tcm-tongue-map.js`, `assets/scripts/tcm-pulse-matrix.js`, `assets/scripts/tcm-charts.js`, `assets/scripts/tcm-translator.js`, `assets/scripts/app/app-tcm.js`, `assets/styles/tcm.css`
  - 修改：`index.html`, `sw.js`, `assets/scripts/record-manager.js`, `assets/scripts/clinical-bridge.js`, `assets/scripts/app/app-core.js`, `assets/scripts/app/app-records.js`, `assets/scripts/i18n.js`, `APIconnect.md`
  - 測試：`doc/tests/phase13_tcm_system_test.py`、`doc/tests/run_all.py`、`doc/tests/baseline/prototype-methods.json`
- **Breaking Changes**: 無。既有四系統資料結構、備份機制（`anatomy-record-legacy-backup`）與既有自動化測試維持 100% 相容。
