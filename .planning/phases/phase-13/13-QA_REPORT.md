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

---

# 第二輪最終重驗（Tester: Hermes，2026-12-02 12:40–12:55 CST）

- **被重驗版本**：分支 `feat/phase-13-tcm`，HEAD `561d33084cdf7682df900c483ac8f20e366ac262`（e174d61 fix + 561d330 docs，自 271de25 起）
- **總結論**：**FAIL（1 中severity 剩餘阻擋項 F-3）**。F-1 產品修復實機確認 PASS、準則 1 全部達標、sw v45 一致、套件 93/0/0；但 Executor 為 F-2 補上的測試斷言經實證**全部恆真（tautological），不具任何回歸防禦能力**，且 F-1 回歸斷言同構恆真 — 違反本 repo AGENTS.md 的 TDD 規則（「先寫測試，並證明它在修改前會失敗」：兩組新斷言對修改前代碼同樣通過）。

## 逐項結果

| # | 重驗項 | 結果 | 實測證據 |
|---|--------|------|----------|
| 1 | 分支 = feat/phase-13-tcm @ 561d330 且 git status 完全乾淨 | PASS | `git rev-parse HEAD` = 561d33084cdf…；`git status --porcelain` 空輸出（commit 後與跑完 93 項測試後各查一次，皆空）。diff 271de25..561d330 僅含：app-records.js（F-1 修復）、phase13 測試（F-2 斷言）、sw.js（v45）、.gitignore（+.omc/）、baseline 兩檔（僅 sw.js 與 clearRecords 雜湊，符合「diff 只出現在改過的方法」）、規劃/openspec/QA 文件 commit |
| 2 | F-1 修正（f1_repro 重驗） | **PASS** | 實機重現（f1_reverify.py）：stub `TcmMediaStore.clearAll` reject 後 `app.clearRecords()` → toast = **「清空失敗：舌象照片未能清除，病歷已保留」（error 級）**、無「已清空所有病歷」、病歷保留（remaining=1、localStorage 仍有紀錄）；正常路徑對照 → toast「已清空所有病歷」且 remaining=0。修復代碼 review：`await clearAll()` + `res.ok === false || res.mediaCleared === false` 分支 + error 通知 |
| 3 | TCM-06 含真實 ANATOMY_INIT 拒絕斷言 | **FAIL → F-3** | 斷言存在但恆真（見下 F-3 實證） |
| 4 | `run_all.py --with-snapshot` 93/0/0 | PASS（但含 F-3 恆真斷言） | 實際輸出 `測試結果: 通過 93, 失敗 0, 跳過 0`，exit 0；原型快照 99 方法一致；跑後 `git status` 仍空 |
| 5 | sw.js v45 一致性（附加） | PASS | CACHE_NAME=anatomy-v45；56 項資產磁碟零缺失（非 CDN）；index.html 全部 script/css 引用皆在快取清單；多餘項僅有意義的 `/`、index.html、manifest.json、2 個 CDN URL |

## 剩餘失敗項目

### F-3（severity: 中，阻擋）新增測試斷言恆真，不具回歸防禦能力

- **位置**：`doc/tests/phase13_tcm_system_test.py` — TCM-02 `test_tongue_zone_click_iso_and_indexeddb_phi_hygiene` 的 F-1 回歸斷言（:113-123）與 TCM-06 `test_blueprint_report_png_fhir_and_xss_safety` 的 ANATOMY_INIT 斷言（:269-294）
- **實證 A（TCM-06 恆真，Chromium 引擎行為）**：
  1. 實測 `window.dispatchEvent(new MessageEvent('message', {origin: 白名單origin, data:{source:'doctor-consultation', type:'ANATOMY_INIT', payload:{caseGroupId:'GRP-REACH-01'}}})` → `app.currentTcmCaseGroupId` 保持 undefined
  2. 分離實驗：直調 `app.consultationBridge._boundMessageHandler({origin, data})` → **成功接受** `GRP-DIRECT-01`（handler 邏輯本身完好）；另掛一個普通 `window.addEventListener('message', probe)` 再 dispatchEvent → **探针也未觸發**（`listenerFired: null`）
  3. 結論：**Chromium 不將合成的 `MessageEvent`（type='message'）經 `dispatchEvent` 交付給任何 'message' 監聽器**。故 TCM-06 三項 `assert init_res[…]'s None` 全數恆真 — 即使把 ANATOMY_INIT 的 origin 白名單與 caseGroupId 正則整段刪掉，測試仍会通过
- **實證 B（TCM-02 F-1 斷言恆真，selector 不存在）**：
  1. `showNotification('QA-C1-PROBE', 'error')` 後實測：通知 div 的 `className === ""`（無 class），`document.querySelector('.notification--error, .toast--error, [data-type="error"], .notification')` → **null**
  2. 全庫 grep：`notification--error` / `toast--error` / `data-type="error"` / `class="notification"` 於 index.html 與 assets/ **零命中** — selector 指向不存在的 class 慣例
  3. 故 `f1_msg` 恆為 `''`，`assert "已清空所有病歷" not in f1_msg` 恆真 — 對修改前（271de25 的 broken 版）代碼同樣通過
- **影響**：無現行安全風險（產品碼經第一輪六向量實測 + 本輪直調實驗確認正確），但 (a) 套件與 docstring 持續宣稱不存在的覆蓋；(b) 未來任何 origin/caseGroupId 驗證或 fail-closed 通知的回歸都**不會被套件捕獲**；(c) 違反 repo AGENTS.md TDD 規則
- **修法建議（供 Executor）**：
  1. TCM-06：改用**直調** `window.app.consultationBridge._boundMessageHandler({ origin, data })`（本輪已實證此路徑有效），origin 取 `'https://evil.example.com'`（白名單外）與 `window.location.origin`（白名單內）搭配合法/65字元/HTML caseGroupId；或維持第一輪證實有效的真 iframe `postMessage`（data: URL 取得真 'null' origin）
  2. TCM-02：通知文字改從 `#notification-container > div` 读取（`Array.from(document.querySelectorAll('#notification-container > div')).map(e => e.textContent)`），勿依賴不存在的 class
  3. 依 TDD 規則，修好的斷言須在 271de25 代碼上先證實會失敗（至少 F-1 斷言：對 broken clearRecords 應捕獲「已清空所有病歷」）
- **重驗方式**：Executor 交回後重跑 `run_all.py --with-snapshot`（93/0/0）+ 以本輪 scratch 腳本複核斷言有效性（`c2_deepdive.py` D4 應變達、TCM-02 selector 應捕獲到 toast 文字）

## 新增觀察項

- **O-4（低）**：F-1 修復的 error 訊息「清空失敗：舌象照片未能清除，病歷已保留」為 (a) 硬編碼中文（未走 I18N.t，英文模式仍顯示中文）；(b) 舌象專有名詞 — 在 Phase 12 既有的「confirm 取消」路徑（無任何 TCM 資料、回傳 `{ok:false, mediaCleared:false}`）也會顯示同樣訊息，語義略偏。屬措辭/i18n 小瑕疵，不阻擋
- **O-2/O-3 已解除**：.omc/ 已入 .gitignore；規劃/openspec 文件已於 561d330 commit

## 第二輪收尾

- 靜態伺服器 8123 已停止（埠已釋放）；測試資料全為合成值零 PHI
- repo 狀態：commit 後與跑完測試後 `git status` 皆空；本追加記錄本身為唯一修改檔（QA 報告，依任務書要求追加）
- 新增 scratch 腳本：`~/.hermes/cache/scratch/phase13_qa/` 下 f1_reverify.py、assertion_vacuity_check.py、c2_deepdive.py（可復用）

---

# 第三輪最終重驗（Tester: Hermes，2026-12-02 13:10–13:25 CST）

- **被重驗版本**：分支 `feat/phase-13-tcm`，HEAD `a8578f9192c05577374bd182e5308afe7c8834db`（`test(tcm): fix F-3 real assertions with positive control for ANATOMY_INIT and notification text`，自 561d330 起）
- **總結論**：**PASS — Mission Complete**。F-3 已修正且經雙向實證（正向：新斷言在 a8578f9 通過；反向 TDD 證明：新斷言在修改前 271de25 代碼上確實失敗）。全套 93/0/0。Phase 13 驗收通過，無剩餘阻擋項。

## 逐項結果

| # | 重驗項 | 結果 | 實測證據 |
|---|--------|------|----------|
| 1 | 分支 = feat/phase-13-tcm @ a8578f9 且 git status 乾淨 | PASS | `git rev-parse HEAD` = a8578f9192c0…；`git status --porcelain` 空輸出。diff 561d330..a8578f9 僅含 `doc/tests/phase13_tcm_system_test.py`（+42/−14）與本 QA 報告（第二輪追加之 commit），**零產品碼修改** |
| 2 | F-3 兩組斷言確實有效（非恆真） | **PASS** | 見下「非恆真雙向實證」 |
| 3 | `run_all.py --with-snapshot` 93/0/0 | PASS | 實際輸出 `測試結果: 通過 93, 失敗 0, 跳過 0`，exit 0；原型快照 99 方法一致 |

## 非恆真雙向實證（f3_nonvacuity.py）

**修正內容 review**：TCM-06 由 `window.dispatchEvent(new MessageEvent(…))` 改為直調 `window.app.consultationBridge._boundMessageHandler({origin, data})`（第二輪實證唯一有效路徑），並新增**正向對照**（合法 origin + `CASE-OK-01`）；TCM-02 改為讀取 `#notification-container.textContent`，並新增 `assert "清空失敗" in f1_msg` 正向檢核。測試檔 `dispatchEvent` 零殘留（grep 確認）。

**正向（a8578f9 頁，新斷言邏輯逐字執行）**：
- TCM-06 四值：`afterValid=CASE-OK-01`（正向對照 → **證明 handler 實際執行**，第二輪的 dispatchEvent 路徑此值會為 undefined）、`afterEvilOrigin=CASE-OK-01`、`afterTooLong=CASE-OK-01`、`afterHtml=CASE-OK-01`（三負向均被拒絕且不覆蓋有效值）
- `isOriginAllowed` 機制實測：惡意 origin `false`、本機 origin `true`、null `false`
- TCM-02：`f1_msg` = `清空失敗：舌象照片未能清除，病歷已保留`，無「已清空所有病歷」→ 兩項斷言皆有意義地通過

**反向 TDD 證明（271de25 worktree 頁 = 修改前產品碼，同一段新斷言邏輯逐字執行）**：
- TCM-02 F-1 斷言：271de25 的 broken `clearRecords` 在 clearAll reject 時仍顯示「**已清空所有病歷**」→ `assert "已清空所有病歷" not in f1_msg` **確實失敗** — 完全符合 repo AGENTS.md TDD 規則「先寫測試，並證明它在修改前會失敗」
- TCM-06 區塊於 271de25 同樣通過（如預期：產品 bridge 代碼兩版相同，F-2/F-3 純為測試覆蓋缺口，非產品 bug）

**邏輯閉環**：正向對照（`afterValid == 'CASE-OK-01'`）排除「handler 未執行」的恆真可能；在此前提下，若 origin 白名單被移除 → `afterEvilOrigin` 變 `CASE-EVIL-01` → 斷言失敗；若 caseGroupId 正則被移除 → `afterTooLong` 變 65 字元 A 串 → 斷言失敗。三項負向斷言均具捕獲回歸之能力。

## 收尾

- 靜態伺服器 8123/8124 已停止；271de25 臨時 worktree 已移除；測試資料全為合成值零 PHI
- repo 狀態：跑完測試後 `git status` 僅本追加記錄一檔（QA 報告，依任務書要求追加；請 Executor/Planner 隨本輪 commit 補交）
- 新增 scratch 腳本：`~/.hermes/cache/scratch/phase13_qa/f3_nonvacuity.py`（可復用）

## 歷史觀察項狀態

- O-4（低，i18n/措辭）：仍保留為非阻塞觀察項，不影響 Mission Complete 裁決，建議後續 phase 順帶處理
- O-1（低，ANATOMY_INIT 部分應用後拒絕）：維持第一輪 Planner 待裁定狀態，非本 phase 阻擋
