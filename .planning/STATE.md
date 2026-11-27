# State: 醫療結構化病歷輸入系統 (anatomy)

**Updated:** 2026-11-27

## Project Reference

See: .planning/PROJECT.md / APIconnect.md

**Core Value:** 讓醫療專業人員透過視覺化解剖圖進行快速防呆標註、病患衛教講解，並與 `DoctorConsultation`（`https://doctor-toolbox.com/DoctorConsultation`）無縫整合。

## Current Status

**Milestone:** v1.2
**Branch:** `feat/phase-11-clinical-education`
**Current Phase:** Phase 12 Complete（Phase 11 & Phase 12 皆已完成並通過 87/87 自動化測試）
**Cache Version:** `anatomy-v37`
**Prototype Snapshot:** 92 methods verified
**Known Minor Issues:** 無

## Completed Phases
- Phase 4～10：品質改善、病歷流程修復、儲存整併、PWA、三系統 SVG、版面與英文介面（已合併於 `master`）
- Phase 11：舊檔歸檔至 `doc/archive/`、移除 `tesseract.js`、Modern Web Guidance 極簡 Popover UI、多個案管理、HIS/SOAP 一鍵複製、ICD-10-CM 補齊、自訂與 Host 快捷範本、衛教中央放大視窗與畫筆層、`APIconnect.md` v1.0
- Phase 12：獨立「✨ 臉部系統（Face）」雙子分頁（`💉 醫美微整` 預設雙側鏡像＋多選批次回填＋Totalizer＋`RecordManager.addAnnotationsBatch` 單次寫入；`🩹 外科／一般處置` González-Ulloa 10 大區 15 區塊單點防呆速記）、`APIconnect.md` v1.1

## Next Steps (When Resuming)
1. 由使用者檢視 `feat/phase-11-clinical-education` 並決定是否合併回 `master`。
2. 進行 `DoctorConsultation`（`https://doctor-toolbox.com/DoctorConsultation`）端之 `<iframe>` + `window.postMessage` 實際串接（參考 `APIconnect.md`）。
3. 可選：在 `doc/tools/` 建立模擬 Doctor Toolbox 的 `demo-host.html` 展示頁驗證雙向資料流。
