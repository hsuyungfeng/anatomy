# Plan 13-04 Summary：現代白話轉譯引擎、三段式藍圖、ClinicalBridge 對接與全套回歸驗收

## 做了什麼
1. **建立 `assets/scripts/tcm-translator.js` (`TcmTranslator`)**：
   - 現代中性白話轉譯引擎、三段式健康藍圖報告（`#tcm-blueprint-stage-1`～`3`）、診所／醫師落款（經 `escapeHtml()` 防護 XSS）、角落中醫小標籤開關與頁尾「臨床衛教輔助參考」免責聲明。
   - Zero-PHI 單頁 PNG 圖卡合成（`exportBlueprintPngDataUrl`）。
   - FHIR R4 Bundle JSON 匯出（`exportFhirTwcmBundle`）：Profile URI 採本地預留 `urn:anatomy:tcm:profile:Observation-tcm-four-diagnosis` 與 `urn:anatomy:tcm:profile:Condition-tcm-pattern`（待官方 TWCM IG 發布後對齊），Condition 綁定 WHO ICD-11 TM1 URI `http://id.who.int/icd/release/11/mms`。
2. **擴充 `assets/scripts/clinical-bridge.js` 與 `APIconnect.md`**：
   - `ANATOMY_READY.payload.capabilities` 新增 `"tcm"`、`"tcm-blueprint-report"`。
   - `ANATOMY_INIT` 支援選配 `caseGroupId`，並強制檢查 `event.origin` 白名單與 `/^[A-Za-z0-9_-]{1,64}$/`，不符即拒絕。
3. **更新 `index.html`、`sw.js` 與原型快照**：
   - 載入 `tcm-translator.js` 並執行 `python3 doc/tests/bump_cache.py` 升版快取至 `anatomy-v44`。
   - 先執行 `python3 doc/tests/snapshot_prototype.py --check` 確認既有 92 個方法雜湊 **0 變動**，僅新增 7 個方法：
     - `+ handleTcmSave`
     - `+ handleTcmSubTabClick`
     - `+ renderTcmBlueprintPanel`
     - `+ renderTcmConstitutionPanel`
     - `+ renderTcmInquiryPanel`
     - `+ renderTcmSystem`
     - `+ updateTcmSubTabsUI`
   - 隨後執行 `python3 doc/tests/snapshot_prototype.py --write` 更新基準至 99 個方法。

## 全套測試輸出
- `python3 doc/tests/run_all.py --with-snapshot`：
  - **通過 93, 失敗 0, 跳過 0**（既有 87 項 + Phase 13 新增 6 項，含原型方法快照比對完全一致）。
- `git diff` 新增行無 `console.log`。
