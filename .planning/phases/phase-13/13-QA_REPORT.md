# Phase 13 QA 驗收報告（Tester: Hermes）

- **驗收時間**：2026-12-02 12:14–12:35 CST
- **被驗收版本**：分支 `feat/phase-13-tcm`，HEAD `271de25`（feat(tcm): add translator, three-page blueprint, FHIR bundle, ClinicalBridge, and full Phase 13 verification）
- **QA 環境**：本機 repo 直接執行 + 獨立 Playwright 實測（靜態伺服器 127.0.0.1:8123，收工已停止）

## 總結論

**FAIL（1 中severity 阻擋項 F-1 + 1 低severity 文件缺陷 F-2 + 準則 1 未達標）**。產品核心功能與安全機制實測全部正常（93/93 測試通過、PHI 防護鏈完整），但 fail-closed 路徑缺 spec 要求的「明確使用者警告」且 UI 誤報成功（F-1，實機重現），另 TCM-06 測試 docstring 宣稱的 ANATOMY_INIT 覆蓋不存在於測試本體（F-2），且工作樹含未提交的 phase 產物（準則 1）。退回 Executor 修復 F-1/F-2 後重驗。

## 驗收準則逐項結果

| # | 準則 | 結果 | 實測證據 |
|---|------|------|----------|
| 1a | 分支 = feat/phase-13-tcm、HEAD = 271de25 | PASS | `git branch --show-current` → `feat/phase-13-tcm`；`git rev-parse HEAD` → `271de25a9e5719c57a5c02015d63d60d2810655f` |
| 1b | git status 乾淨 | **FAIL** | 2 個 tracked 修改（`.planning/ROADMAP.md`、`13-03-SUMMARY.md`）+ 12 組 untracked（`.omc/`、`13-01..04-PLAN.md`、`13-PLAN.md`、`13-PLAN-REVIEW.md`、`openspec/changes/add-tcm-record-system/` 全目錄）。mtime 歸屬：全部 2026-12-02 11:18–12:03（早於本次 QA 12:14 開始）＝ Executor 未提交的規劃/規格產物，非本次侵入；產品碼（assets/、doc/、sw.js、index.html）零修改。`.omc/` 未列入 .gitignore |
| 2 | `python3 doc/tests/run_all.py --with-snapshot` 0 失敗 0 跳過 | PASS | 實際輸出：`測試結果: 通過 93, 失敗 0, 跳過 0`，exit 0。含 Phase 13 六項：TCM-01 tab/五子分頁、TCM-02 舌圖+IndexedDB PHI、TCM-03 脈診矩陣、TCM-04 十問連鎖、TCM-05 體質雙軌雷達、TCM-06 藍圖+PNG+FHIR+XSS，全部 [PASS]；原型方法快照 99 個方法完全一致。跑前後 `git status` 比對零新增污染 |
| 3a | 牙齒系統載入時 #tcm-sub-tabs 隱藏 | PASS | 靜態：index.html:170 初始 `hidden` 屬性 + tcm.css:2 `display:none` 雙重防護（仅 `--visible` 且非 `hidden` 時 flex）。實機：fresh context 載入後 `tcmHiddenAttr=true, tcmDisplay=none, offsetParent=null, tcmViewHidden=true`，同時 teeth-sub-tabs 可見 |
| 3b | IndexedDB 去 EXIF | PASS | tcm-media-store.js `stripExifViaCanvas()` 離屏 Canvas 重繪為 webp（EXIF/GPS 不隨 Canvas 保留）、丟棄原始檔名改用 `crypto.randomUUID` mediaId、>1200px 縮放。TCM-02 實測：`localStorage['medicalRecords']` 無 `data:image/`（僅存 mediaRef.mediaId） |
| 3c | IndexedDB fail-closed 級聯清除 | **PARTIAL → 見 F-1** | 機制本身 PASS：TCM-02 實測 store 缺失時 `clearAll()` 回傳 `mediaCleared:false` 且病歷保留；正常路徑級聯清除後 `listPhotosByCaseGroup` 剩 0；單筆刪除含 mediaRef 而 store 缺失時中止刪除（record-manager.js:531-538）。但 spec SHALL 的「surface an explicit user warning」未實現 → F-1 |
| 3d | XSS escapeHtml() 防護 | PASS | 靜態：tcm-translator.js `renderBlueprint` 內所有使用者資料經 `esc()`（escapeHtml 或 fallback）後才入 innerHTML（落款 clinic/doc 先 esc 再插值）；app-records.js 全量 escapeHtml 覆蓋。實機（TCM-06）：診所名稱欄注入 `<img src=x onerror="window.__xss=1">` + input 事件後 `window.__xss === undefined` |
| 3e | ANATOMY_INIT caseGroupId origin 與格式驗證 | PASS（產品）/ 見 F-2（測試覆蓋） | 靜態：clinical-bridge.js:453 `isOriginAllowed`（白名單：doctor-toolbox.com、localhost、127.0.0.1）；:473 正則 `/^[A-Za-z0-9_-]{1,64}$/` 不符即拒絕+不儲存+回退匿名 encounterId。Tester 獨立實測（套件缺失此覆蓋，見 F-2）：B1 含 HTML 的 caseGroupId 拒絕且無 XSS 且 localStorage 乾淨；B2 65 字元拒絕；B3 合法 `GRP-QA-13` 接受；B4 data: URL iframe（origin='null'）拒絕；B4b synthetic `https://evil.com` 拒絕；B5 錯誤 source 忽略 — 全部正確 |
| 3f | git diff phase-11..HEAD 新增行無 console.log | PASS | `git diff feat/phase-11-clinical-education..HEAD --unified=0 \| grep -E '^\+.*console\.log'` 僅命中 .md 文件行（描述該檢查項本身的文字），程式碼新增行零命中。index.html 既有 2 處 console.log 屬 M2.5-09 PWA commit（4a656e2），非本 phase |
| 3g | sw.js CACHE_NAME 與 ASSETS_TO_CACHE 一致 | PASS | CACHE_NAME `anatomy-v38`（phase-11）→ `anatomy-v44`（本 phase，已升版）；ASSETS_TO_CACHE 56 項全部存在於磁碟（含有意為之的 `'/'` 根快取項）；Phase 13 七個新檔（tcm.css、tcm-media-store.js、tcm-tongue-map.js、tcm-pulse-matrix.js、tcm-charts.js、tcm-translator.js、app-tcm.js）同時在 index.html script 清單與 ASSETS_TO_CACHE；index.html 全部 35 個 script 與 8 個 stylesheet 皆在快取清單 |
| 3h | `openspec validate add-tcm-record-system --strict` | PASS | 輸出 `Change 'add-tcm-record-system' is valid`，exit 0 |

## 失敗項目清單

### F-1（severity: 中，阻擋）fail-closed 路徑缺明確使用者警告，且 UI 誤報「已清空」成功

- **位置**：`assets/scripts/app/app-records.js:31-40`（`clearRecords()`）＋ `assets/scripts/record-manager.js:1188-1208`（`clearAll()` TCM 路徑 dispatch `records:clear-failed`）
- **規格依據**：openspec spec.md「Fail-closed cascade deletion」Scenario：clearAll() SHALL fail-closed（return `{ok:false, mediaCleared:false}` **and surface an explicit user warning** rather than silently leaving orphaned medical image PHI）
- **實機重現**（scratch/f1_repro.py，本 session 實測）：
  1. 注入含 `mediaRef.mediaId` 的 TCM 合成病歷
  2. stub `TcmMediaStore.clearAll` → `Promise.reject`
  3. `window.confirm = () => true`，呼叫 `app.clearRecords()`
  4. 結果：`#notification-container` 顯示 **「ℹ 已清空所有病歷」**（成功語氣），而 `getAllAnnotations().length === 1`、localStorage 仍有該紀錄（fail-closed 資料保留正確），全程無任何警示
- **根因**：
  1. `recordManager.clearAll()` TCM 路徑回傳 **Promise**，`clearRecords()` 以 `if (…clearAll())` 真值判斷 → Promise 恆為 truthy → 無條件進入成功分支並顯示成功通知；且未 await 結果
  2. `record-manager.js` dispatch 的 `records:clear-failed` 事件全庫無任何 UI 監聽器（grep assets/ 僅 record-manager.js 三處 dispatch、零處 listen）
- **影響**：無 PHI 洩漏（fail-closed 資料完整保留），但使用者在清除失敗時收到「已清空所有病歷」的誤導性成功訊息，違反 spec 明文要求
- **修法建議**：`clearRecords()` 改為 `const res = await this.recordManager.clearAll(); if (res && res.ok) { …成功通知 } else { 顯示明確警示（如 showNotification(error) 說明媒體清除失敗、病歷未清除）}`；或另加 `records:clear-failed` 事件 UI 監聽器。同時順帶修正「confirm 取消回傳 object 也為 truthy」的既有同型問題
- **重驗方式**：重跑 f1_repro.py（應顯示警示且無成功通知）＋ `run_all.py --with-snapshot` 維持 0 失敗 0 跳過

### F-2（severity: 低，文件/覆蓋缺陷）TCM-06 測試 docstring 宣稱的 ANATOMY_INIT 覆蓋不存在

- **位置**：`doc/tests/phase13_tcm_system_test.py` `test_blueprint_report_png_fhir_and_xss_safety` docstring 第 4 項「驗證 ANATOMY_INIT 拒絕非法 origin 或含 HTML/超長 caseGroupId」
- **實證**：測試本體（:231-255）僅有三段式可視性、XSS 注入、PNG DataURL、FHIR Bundle 四組斷言，**無任何 ANATOMY_INIT 相關斷言**
- **影響**：產品碼此路徑經 Tester 獨立實測確認正確（見 3e），但自動化回歸缺防線；docstring 與測試內容不符本身即文件缺陷
- **修法建議**：補實 ANATOMY_INIT 斷言（允許 origin + 合法/非法 caseGroupId、null origin 拒絕；可用 `iframe.src='data:text/html,…'` 取得真 'null' origin — 注意 **srcdoc iframe 繼承父頁 origin**，會造成假陽性通過）

## 附註（非阻塞觀察項）

- **O-1（低）**：`ANATOMY_INIT` handler 中 caseGroupId 校驗發生在 encounterId/records 處理之後，非法 caseGroupId 時先前欄位已應用才 `return`（clinical-bridge.js:463-478）。spec 措辭為「reject the message」，現行實作對單一欄位採「部分應用後拒絕」，安全結果等同（非法值未存），請 Planner 裁定是否要求全訊息前置校驗
- **O-2（低）**：`.omc/`（agent 狀態目錄）未列 .gitignore，建議補上
- **O-3**：準則 1b 的未提交清單（openspec change 目錄、PLAN 系列、ROADMAP.md 修改）屬本 phase 產物，建議 Executor 以獨立 commit 補交（.omc/ 除外），交 Planner 對新 commit 重驗準則 1b

## 測試資料與收尾

- 所有測試資料為合成值（`GRP-QA-13`、`qa-f1-0001`、1x1 透明 PNG 等），零真實 PHI
- 收尾：靜態伺服器 8123 已停止（埠已釋放）；repo `git status` 與 session 開始時完全一致（QA 零污染）；scratch 腳本留存於 `~/.hermes/cache/scratch/phase13_qa/`（tcm_live_check.py、f1_repro.py）可復用
