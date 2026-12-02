# Implementation Tasks: add-tcm-record-system (Phase 13)

> **前置閘門**：須經 PlanChecker（Claude）核准放行，且使用者確認 `proposal.md` 中之共用介面與 Schema 影響清單後，於獨立分支 `feat/phase-13-tcm`（起點 `feat/phase-11-clinical-education`）開始實作。

## 1. TDD Red-Light Test Suite & Core Data Layer (Plan 13-01)
- [x] 1.1 建立 `doc/tests/phase13_tcm_system_test.py` 端到端自動化測試（含真實滑鼠點擊 `locator.click` 驗證舌區、脈位、問診連鎖、體質雷達與問卷彈窗、五行連動、IndexedDB 照片去 EXIF／對比／級聯刪除／降級、三段式報告、LINE PNG、FHIR TWCM IG 結構與 XSS 防護）並掛載至 `doc/tests/run_all.py`
- [x] 1.2 建立三大結構化 JSON 詞庫（皆附 `_meta.sources` 標準版本與出處）：`data/tcm-terminology.json`、`data/tcm-constitution-ccmq.json`、`data/tcm-translation-rules.json`（採中性合規醫療衛教語氣）
- [x] 1.3 擴充 `assets/scripts/record-manager.js` 支援 `system: 'tcm'`、`getTcmRecordsByDomain()`，以及 `clearAll()` 與單筆刪除時級聯呼叫 `TcmMediaStore` 清理照片

## 2. Tongue Map, IndexedDB Media Store, Pulse Matrix & Entry Shell (Plan 13-02)
- [x] 2.1 建立 `assets/scripts/tcm-media-store.js`（IndexedDB `anatomy-tcm-media`、Canvas 重繪去 EXIF/GPS、不存原始檔名、`clearAll`／`deletePhoto`／`gcOrphans`、IndexedDB 不可用時記憶體降級且不寫懸空 `mediaId`）
- [x] 2.2 建立 `assets/scripts/tcm-tongue-map.js`（5 大分區 SVG 舌背／舌底圖譜、ISO 23961-1 選項、以匿名 `caseGroupId` 串聯之初複診照片滑桿對比器）
- [x] 2.3 建立 `assets/scripts/tcm-pulse-matrix.js`（左右寸關尺 SVG 手腕圖、6 部能量柱狀圖、30 秒快速介面 ＋ 可展開 ISO 23961-2 八要素／ISO 22894 JSON 匯入）
- [x] 2.4 提前接線 `index.html` 主頁籤（`data-system="tcm"`）、`#tcm-sub-tabs`、`app-tcm.js` 基礎骨架、`tcm.css`、`app-core.js` 與 `sw.js` 載入，使 TCM-01～TCM-03 於本計畫結束即可獨立驗收轉綠

## 3. Inquiry Chain, Constitution Radar & Yin-Yang / Five Elements (Plan 13-03)
- [x] 3.1 建立 `assets/scripts/tcm-charts.js`（純 SVG CCMQ 9 體質雷達圖含初複診疊圖、BCQ 3 軸條狀儀、陰陽耗能／儲能平衡儀、五行生剋互動拓樸圖）
- [x] 3.2 完善 `assets/scripts/app/app-tcm.js`（聞問十問卡片＋連鎖反應自動提示、雙軌滑桿＋四診推估＋CCMQ-30/BCQ 現場問卷彈窗、臨床輔助參考免責標示）
- [x] 3.3 補齊 `assets/styles/tcm.css` 與 `assets/scripts/i18n.js` 雙語對照，驗證 TCM-04 與 TCM-05 轉綠

## 4. Translation Engine, Three-Page Blueprint Report, ClinicalBridge & Verification (Plan 13-04)
- [x] 4.1 建立 `assets/scripts/tcm-translator.js`（現代白話轉譯引擎、三段式 A4 列印／PDF 報告、Zero-PHI 單頁 PNG 圖卡合成、診所／醫師落款與中醫小標籤開關、FHIR TWCM IG R4 Bundle JSON 匯出）
- [x] 4.2 擴充 `assets/scripts/clinical-bridge.js` 與 `APIconnect.md`（四大專科快捷 Presets、中醫 SOAP 自動生成、`system=tcm` 與選配 `caseGroupId` postMessage 對接）
- [x] 4.3 更新 `sw.js` `ASSETS_TO_CACHE` 並執行 `python3 doc/tests/bump_cache.py` 升版 `CACHE_NAME`
- [x] 4.4 驗證本次 `git diff` 新增行無 `console.log`；執行 `python3 doc/tests/snapshot_prototype.py --check` 附上完整 diff 確認既有 92 個方法雜湊未變且僅新增 `tcm*` / `renderTcm*` / `handleTcm*` / `updateTcm*` 後 `--write`；執行 `python3 doc/tests/run_all.py --with-snapshot` 確認全套測試（以實際輸出總數為準）0 失敗、0 跳過
