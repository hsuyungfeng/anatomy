# State: 醫療結構化病歷輸入系統 (anatomy)

**Updated:** 2026-12-02

## Project Reference

See: .planning/PROJECT.md / APIconnect.md

**Core Value:** 讓醫療專業人員透過視覺化解剖圖進行快速防呆標註、病患衛教講解，並與 `DoctorConsultation`（`https://doctor-toolbox.com/DoctorConsultation`）無縫整合。

## Current Status

**Milestone:** v1.3
**Branch:** `feat/phase-13-tcm`
**Current Phase:** Phase 13 Complete（93/93 自動化測試全數通過，Tester Hermes 三輪獨立驗收 Mission Complete）
**Cache Version:** `anatomy-v45`
**Prototype Snapshot:** 99 methods verified
**Known Minor Issues:** 非阻塞觀察項 O-1（`ANATOMY_INIT` 驗證順序）與 O-4（`clearRecords` 失敗訊息 i18n），留待後續 phase 優化

## Completed Phases
- Phase 4～10：品質改善、病歷流程修復、儲存整併、PWA、三系統 SVG、版面與英文介面（已合併於 `master`）
- Phase 11：舊檔歸檔至 `doc/archive/`、移除 `tesseract.js`、Modern Web Guidance 極簡 Popover UI、多個案管理、HIS/SOAP 一鍵複製、ICD-10-CM 補齊、自訂與 Host 快捷範本、衛教中央放大視窗與畫筆層、`APIconnect.md` v1.0
- Phase 12：獨立「✨ 臉部系統（Face）」雙子分頁（`💉 醫美微整` 預設雙側鏡像＋多選批次回填＋Totalizer＋`RecordManager.addAnnotationsBatch` 單次寫入；`🩹 外科／一般處置` González-Ulloa 10 大區 15 區塊單點防呆速記）、`APIconnect.md` v1.1
- Phase 13：獨立「🌿 中醫系統（TCM）」五大子分頁（舌診分區 SVG＋去 EXIF IndexedDB 多期照片對比與 fail-closed 級聯清除、脈診三部九候能量柱＋ISO 23961-2／22894、聞問十問連鎖反應、王琦 CCMQ 9 體質雷達＋台灣 BCQ 3 軸＋陰陽平衡儀＋五行生剋圖、現代中性白話轉譯引擎＋三段式 A4 藍圖報告＋Zero-PHI PNG＋FHIR R4 Bundle＋Doctor Toolbox API `caseGroupId` 驗證）

## Next Steps (When Resuming)
1. 由使用者檢視 `feat/phase-11-clinical-education` 並決定是否合併回 `master`。
2. 進行 `DoctorConsultation`（`https://doctor-toolbox.com/DoctorConsultation`）端之 `<iframe>` + `window.postMessage` 實際串接（參考 `APIconnect.md`）。
3. 可選：在 `doc/tools/` 建立模擬 Doctor Toolbox 的 `demo-host.html` 展示頁驗證雙向資料流。
