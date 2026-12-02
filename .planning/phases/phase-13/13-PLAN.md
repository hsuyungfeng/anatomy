# Phase 13 總計畫：高額自費中醫結構化病歷與健康藍圖系統（TCM System）

- **OpenSpec Change ID**：`add-tcm-record-system`（`openspec/changes/add-tcm-record-system/`）
- **開發分支**：獨立分支 `feat/phase-13-tcm`（自 `feat/phase-11-clinical-education` 切出；完成後僅 commit，**不 push**）
- **目標**：在 `anatomy` 純靜態 PWA 新增第五大系統「🌿 中醫系統（`system: 'tcm'`）」，整合四診視覺化（舌診互動分區＋IndexedDB 初複診照片對比、脈診左右寸關尺能量柱＋ISO 23961-2／22894、聞問十問連鎖反應）、雙軌體質評估（王琦 CCMQ 9 體質雷達圖＋台灣 BCQ 3 軸）、陰陽平衡儀、五行部門生剋圖，以及現代白話轉譯引擎與三段式健康藍圖報告（A4 列印／PDF ＋ Zero-PHI 單頁 PNG 圖卡 ＋ FHIR TWCM IG 匯出）。

## 共用介面與資料庫結構影響清單（依 `Desktop/AGENTS.md` §1 須經使用者確認）
1. **`RecordManager`（`assets/scripts/record-manager.js`）**：擴充 `matchesSystem()`／`resolveSystem()` 辨識 `tcm`、新增 `getTcmRecordsByDomain()`；`clearAll()` 與單筆刪除級聯呼叫 `TcmMediaStore` 刪除無引用舌象照片；`backupAllData()` 僅含結構化 JSON（不含影像二進位）。
2. **Annotation Schema v2.1 → v2.2（向後相容）**：新增 `system: 'tcm'`、`tcmDomain`、`visitStage`、`caseGroupId`（匿名跨訪次碼，由 Host 注入或醫師本機產生；預設退回 `encounterId` 單次範圍）及四診／體質結構化欄位。
3. **跨系統通訊協定（`clinical-bridge.js` & `APIconnect.md`）**：`ANATOMY_READY` 新增 `"tcm"`, `"tcm-blueprint-report"`；`ANATOMY_INIT` 支援選配 `caseGroupId`；`ANATOMY_SAVE` 輸出中醫 SOAP 與藍圖 PNG；URL Query `system` 支援 `tcm`。
4. **醫療內容與法遵提醒**：詞庫標註標準版本出處，所有判讀與報告均標示「臨床衛教輔助參考，實際診斷與治療方針請依執業中醫師專業判斷為準」；預設患者文案採中性醫療衛教用語（避免廣告化詞彙），匯出 PNG 預設 Zero PHI。

- **第一道閘門（13-01 動工前 — 使用者確認閘門）**：✅ 已於 2026-12-02 獲使用者核可（確認將透過 API 與 Doctor Toolbox 對接，放行 `13-01`～`13-03`）。
- **第二道閘門（13-04 動工前 — 法遵與執業中醫師確認閘門）**：✅ 已於 2026-12-02 獲使用者「確認放行」（核可免責聲明、中性衛教用語、Zero-PHI PNG 與 Doctor Toolbox API 串接規格），放行執行 `13-04`。

## 計畫清單（依序執行）
1. `13-01-PLAN.md` — TDD 紅燈 WIP 測試套件、附標準出處之三大詞庫 JSON 與 `RecordManager` 擴充（TCM-01～06）
2. `13-02-PLAN.md` — 舌診互動 SVG、IndexedDB 照片去 EXIF／級聯刪除／降級（`TcmMediaStore`）、脈診三部九候與主頁籤接線（獨立驗證 TCM-01～03 轉綠）
3. `13-03-PLAN.md` — 聞問連鎖反應、CCMQ 9 體質雷達圖＋台灣 BCQ 3 軸、陰陽平衡儀、五行生剋圖與問卷彈窗（獨立驗證 TCM-04～05 轉綠）
4. `13-04-PLAN.md` — 現代白話轉譯引擎、三段式 A4 藍圖報告、Zero-PHI 單頁 PNG、FHIR TWCM IG 匯出、`ClinicalBridge`、`sw.js` 升版、原型快照 diff 檢核與全套 0 失敗回歸驗收

## 專案紅線檢查清單
- [ ] 獨立分支 `feat/phase-13-tcm` 開發，不 push
- [ ] 零 npm / 零打包工具，純靜態 `<script>` 載入，同步更新 `index.html` 與 `sw.js` `ASSETS_TO_CACHE` 並升版 `CACHE_NAME`
- [ ] 舌象照片屬醫療影像 PHI：Canvas 重繪剝除 EXIF/GPS、不存原始檔名、僅存 IndexedDB；`clearAll()` 與單筆刪除級聯清除＋孤兒 GC；IndexedDB 不可用時降級記憶體預覽且不寫懸空 `mediaId`
- [ ] 所有插入 `innerHTML` 之動態／使用者字串皆經 `escapeHtml()`（含自動化 XSS 測試）
- [ ] 本次 `git diff` 新增行不得含 `console.log`；既有 92 個原型方法雜湊不得變動，僅允許新增 `tcm*`/`renderTcm*`/`handleTcm*`/`updateTcm*`
- [ ] 最終 `python3 doc/tests/run_all.py --with-snapshot` 0 失敗、0 跳過（測試總數以實際執行輸出為準）
