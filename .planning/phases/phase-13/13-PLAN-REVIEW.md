# Phase 13 PlanChecker 審查報告：中醫結構化病歷與自費健康藍圖系統（TCM System）

- **審查角色**：PlanChecker（Claude）
- **審查對象**：`openspec/changes/add-tcm-record-system/`（proposal.md、design.md、tasks.md、specs/tcm-record-system/spec.md）與 `.planning/phases/phase-13/`（13-PLAN.md、13-01 ～ 13-04-PLAN.md）
- **對照規範**：`anatomy/AGENTS.md`、`Desktop/AGENTS.md`
- **審查方式**：靜態審查（讀檔與 grep），未執行 `openspec validate --strict` 與 `run_all.py`

## 裁決：【退回修訂 (REVISE)】

規劃方向可行，技術選型符合純靜態 PWA 限制。但有 1 項治理前置條件、3 項與既有規範衝突的流程問題，以及數項 PHI 與資料一致性漏洞，須修訂後才能放行。

---

## 已核對的事實

| 項目 | 結果 |
|---|---|
| `record-manager.js`、`clinical-bridge.js`、`app-core.js`、`sw.js`、`index.html`、`svg-viewport.js`、`utils.js`（含 `escapeHtml`） | 皆存在 |
| `doc/tests/snapshot_prototype.py`、`bump_cache.py`、`baseline/prototype-methods.json` | 存在，基準為 92 個方法，與計畫一致 |
| `sw.js` 目前 `CACHE_NAME` | `anatomy-v38` |
| 既有 `renderXxx` 方法 | `renderEyeDiagram`、`renderFaceMap` 等，無 `renderTcm*` 衝突 |
| `medicalRecords` 直接存取 | 僅在 `record-manager.js` 內，邊界目前乾淨 |
| `data/tcm-*.json` | 尚未建立，符合預期 |
| 當前 git 分支 | `feat/phase-11-clinical-education`，不是獨立分支 |
| 既有 `console.log` | 4 個檔案共 5 處，屬既有債務 |
| 既有 `clearAll()`（`record-manager.js:1144`） | 只呼叫 `replaceAllAnnotations([])`，不清 IndexedDB |

---

## 必改清單（REVISE）

### A. 治理與流程（阻擋項）

1. **未取得使用者確認即執行**。`Desktop/AGENTS.md` §1 規定：修改共用介面或資料庫結構前，必須先列出影響清單並徵詢使用者確認。本案會修改 `RecordManager`、新增 Annotation v2.2 schema、修改 `clinical-bridge.js`（`ANATOMY_READY`／`ANATOMY_SAVE` 協定）。需在 proposal 或 13-PLAN 內附影響清單，並記錄使用者確認。
2. **未規劃獨立分支**。`anatomy/AGENTS.md` 規定「在獨立分支上工作」。目前所在分支是 phase-11。需在 13-PLAN 指定分支名稱與起點，例如 `feat/phase-13-tcm`。
3. **13-01 與 `run_all` 0 失敗閘門衝突**。13-01 驗收寫「新增 6 支紅燈測試，既有 87 項全過」，但 `anatomy/AGENTS.md` 規定修改後必須 0 失敗、0 跳過。需明確定義：紅燈測試以獨立 marker／xfail 隔離並排除於閘門，或放在 WIP commit 且不得使閘門呈現通過狀態。同時需附上「修改前失敗」的證據，符合 TDD 規範。

### B. 資料一致性與 PHI

4. **`clearAll()` 與刪除路徑未級聯清除照片**。`clearAll()` 只清 `medicalRecords`，會留下 `anatomy-tcm-media` 的孤兒舌象照片，造成 PHI 殘留。需規定：清空、單筆刪除、`backupAllData` 是否包含照片，並提供孤兒 blob 的 GC 機制。spec 目前沒有對應 scenario。
5. **`caseGroupId` 定義自相矛盾**。design §2.2 寫「預設等於 `encounterId`」，但若 `encounterId` 每次就診都重新生成，就無法連結初診與複診，與 spec 的跨訪次對比需求衝突。需定義 `caseGroupId` 的產生與指派來源（例如醫師端指派的去識別化代碼），並說明 `encounterId` 的生命週期。
6. **舌象照片屬醫療影像 PHI，Zero PHI 條款不足**。目前只列姓名、身分證、生日、電話。需明文要求：Canvas 重繪以剝除 EXIF／GPS 中繼資料、禁止保存原始檔名、照片不得進入 `localStorage`，並在 spec 補一則 scenario。
7. **IndexedDB 不可用時的降級行為未定義**。design 寫「當次記憶體預覽並提示」，但未說明重新整理後照片是否遺失，以及是否會造成 `medicalRecords` 中出現懸空 `mediaId`。需補 spec scenario。

### C. 可測性與分段驗收

8. **13-02 無法獨立驗收**。TCM-02／TCM-03 依賴 `index.html` 入口與子分頁，這些要到 13-03 才接線。13-02 的驗收標準寫「整合進 `app-tcm.js` 後可獨立驗證」，實際上等同延後。建議 13-02 即加入 `index.html` script 清單與 `sw.js`，或將 TCM-02／03 的驗收移到 13-03。
9. **FHIR TWCM IG 匯出缺少可測斷言**。13-04 只寫「符合 R4 Bundle `Observation`／`Condition`」，但未列出 TWCM IG 的 profile URL、CodeSystem 或驗證工具（例如 HL7 validator）。需說明驗證方式，否則 TCM-06 的結構斷言無法證明合規。
10. **spec 缺少 XSS 與點擊類 scenario**。13-04 要求 XSS payload 經 `escapeHtml()` 轉義，但 spec 中沒有對應 Requirement。`anatomy/AGENTS.md` 要求點擊類互動至少一項用真實滑鼠點擊，spec 只有部分 scenario 寫明，體質問卷與藍圖匯出未寫。建議補齊。
11. **測試基數需以實際輸出為準**。我 grep `def test_` 約得 86 項，與文件中的 87 不完全吻合，可能有 helper 或計數方式不同。13-04 的「87＋6＝93」須以 `run_all.py` 實際輸出為準。

### D. 醫療內容與合規（需外部審核）

12. **臨床參數需來源與版本標註，並經中醫師審核**。CCMQ 0–100 轉化公式參數、BCQ 三軸閾值、ICD-11 TM1 代碼、ISO 23961／22894 詞彙，目前都沒有列出版本與出處。13-01 應附來源清單；在醫師審核前，TCM 判讀結果應標示為「輔助參考」。
13. **病患端用語與傳送需法遵確認**。「去焦慮」「減重體雕」「備孕」等用語，以及透過 LINE 傳送的 PNG 圖卡，涉及醫療廣告規範與個資傳送，建議先由診所法遵確認，再進入 13-04 實作。

### E. 既有規範的小修正

14. **`console.log` 驗收應只檢查新增行**。既有 5 處不應讓新檔案的驗收失敗，建議改為「本次 diff 不新增 `console.log`」。
15. **13-03 方法命名需附 snapshot diff**。13-04 的 `--write` 必須附上新增方法清單，並確認只有 `tcm`／`renderTcm*`／`handleTcm*`／`updateTcm*` 前綴的新增，且不得改動既有 92 個方法的雜湊。

---

## 可保留的設計

- Zero PHI 將 `medicalRecords` 與 IndexedDB 分離，只存 `mediaId`，方向正確。
- 使用 `defineAppMethods` 與前綴命名，與既有模式一致。
- 13-01 到 13-04 的順序與 `sw.js`、`CACHE_NAME` 升版流程符合專案規範。
- 不 push、commit 後交由使用者審查，符合 `anatomy/AGENTS.md`。

---

## 建議的下一步

請 Planner（agy Gemini 4 Neon）先處理第 1 到 3 項與第 4 到 7 項，並附上影響清單送使用者確認。修訂後重新送審。第 12 與 13 項需要中醫師與法遵人員參與，無法由程式端獨立完成。

---

# 第二輪複審（Round 2）

- **複審對象**：Planner 修訂後之 `openspec/changes/add-tcm-record-system/`（proposal／design／tasks／spec）與 `.planning/phases/phase-13/`（13-PLAN、13-01～13-04）
- **複審方式**：逐條對照第一輪 15 項；重跑 `openspec validate add-tcm-record-system --strict`，結果為 **valid**（已實際執行，非沿用 Planner 聲明）
- **當前 git 分支**：`feat/phase-11-clinical-education`（符合：獨立分支 `feat/phase-13-tcm` 依計畫於 13-01 Task 1 才建立，尚未實作）

## 第一輪 15 項逐條結果

| # | 項目 | 結果 | 依據 |
|---|---|---|---|
| 1 | 影響清單與使用者確認閘門 | ✅ 文件已落實 | proposal「Shared Interface & Schema Impact List」、13-PLAN 影響清單、tasks 前置閘門；**實際使用者核可尚未取得，須於派發 Executor 前完成** |
| 2 | 獨立分支 `feat/phase-13-tcm` | ✅ | design §1、13-01 Task 1、13-PLAN 紅線 |
| 3 | 13-01 紅燈 WIP 與 0 失敗閘門 | ✅ | 13-01 明列「不得宣告通過 0 失敗閘門」，0 失敗由 13-04 收尾驗收；修改前失敗證據記入 `13-01-SUMMARY.md` |
| 4 | `clearAll()` 與單筆刪除級聯、孤兒 GC | ⚠ 文件已落實，但有 fail-open 漏洞（見 N2） | design §2.2、spec「Cascade deletion」scenario、tasks 1.3 |
| 5 | `caseGroupId`／`encounterId` 生命週期 | ⚠ 文件已落實，但 Host 雜湊方式有風險（見 N1） | design §2.1 |
| 6 | 舌象照片 Canvas 去 EXIF、不存檔名 | ✅ | design §1、§2.2；spec scenario；13-01 測試項 |
| 7 | IndexedDB 降級不寫懸空 `mediaId` | ✅ | design §2.2（`persistable: false`）、spec scenario、13-02 Task 1 |
| 8 | 13-02 提前接線，TCM-01～03 獨立驗收 | ✅ | 13-02 Task 4、驗收標準 |
| 9 | FHIR TWCM IG 結構斷言 | ⚠ 部分通過（見 N3） | design §2.4 列出 profile URL 與 CodeSystem URI；HL7 Validator 列為外部選配 QA |
| 10 | XSS 與真實滑鼠點擊 scenario | ✅ | spec 新增 XSS scenario 與多項 `via real mouse click` scenario |
| 11 | 測試基數以實際輸出為準 | ✅ | tasks 4.4、13-04 驗收已移除硬寫 87+6=93 |
| 12 | 標準版本出處與臨床輔助免責 | ⚠ 文件已落實，出處需核對（見 N4） | design §2.3 `_meta` 規範、UI 與報告頁尾免責文字 |
| 13 | 中性合規文案與 Zero-PHI PNG | ⚠ 文案已落實，缺法遵簽核閘門（見 N5） | design §2.3、13-04 Task 1 |
| 14 | `console.log` 只檢查新增行 | ✅ | design §3 風險表、13-02／13-03／13-04 驗收 |
| 15 | snapshot diff 檢核 | ✅ | 92 個基準已核對一致；13-03 預檢、13-04 附完整 diff 後 `--write` |

## 第二輪新發現

**N1（必改）— Host 注入的 `caseGroupId` 允許「去識別化雜湊」，對台灣身分證字號不安全。**
design §2.1 寫「由 Host 系統以去識別化雜湊或匿名編號指派」。台灣身分證字號只有 1 個英文字母加 9 碼數字，空間很小，若以無鹽（unsalted）雜湊，攻擊者可窮舉還原，等同 PHI 洩漏。
- 必改：規定 Host 端只能使用**隨機不可逆匿名編號**，或以**金鑰保護的 HMAC**（金鑰不在前端）產生；禁止對身分證、病歷號、電話等直接做無鹽雜湊。spec 補一條 scenario 或在 design 明文禁止。

**N2（必改）— `clearAll()` 的級聯清除為 fail-open。**
13-01 Task 3 寫「若 `window.TcmMediaStore` 存在則同步清理」，表示若腳本載入失敗或順序錯誤，清空病歷時照片會被靜默略過，造成 PHI 殘留。design §2.2 的寫法卻是「同步呼叫 `TcmMediaStore.clearAll()`」，兩者互相矛盾。
- 必改：統一為 fail-closed：`clearAll()` 必須呼叫媒體清除；若 `TcmMediaStore` 不可用，應中止並提示，或至少在 UI 明確告知「照片未清除」。13-01 測試應加入「模擬 TcmMediaStore 缺失時 clearAll 行為」的紅燈案例。

**N3（上閘門前必核對）— FHIR profile URL 與 TWCM IG 版本未經核實。**
design §2.4 的 `https://twcore.mohw.gov.tw/ig/twcm/StructureDefinition/Observation-tcm-four-diagnosis` 等 URL，我在本次審查中無法線上核對，且名稱看起來是規劃者設定而非官方既有 profile。
- 要求：13-04 Task 1 執行前，須附上官方 TWCM IG 的 canonical URL 清單與版本號並核對；若無法核實，改用明確標註為「本地 profile（待官方對齊）」的 URL，並在 SUMMARY 說明。TCM-06 的斷言以此為準。

**N4（應核對）— 標準出處的版本與作者歸屬需以原文核對。**
design §2.3 的 ISO 23961-1:2021、ISO 23961-2:2021、ISO 22894:2020、ZYYXH/T157-2009 等版號，以及「台灣 BCQ 由蘇奕彰教授團隊／Taiwan Biobank 驗證」的歸屬，我無法在本次審查中確認。
- 要求：13-01 Task 2 的 `_meta.sources` 需附原文或官方頁面連結與取得日期，由執行者於 SUMMARY 逐項打勾；未能核實的項目應標示為「待確認」，不得寫成既定事實。

**N5（必改，前置閘門）— 法遵與中醫師審核缺少明確簽核節點。**
第一輪建議「先由診所法遵確認，再進入 13-04」，但目前只在 13-PLAN 影響清單第 4 項寫了「法遵提醒」，沒有阻擋性閘門。
- 必改：在 13-PLAN「使用者確認閘門」旁新增第二道閘門：**13-04 動工前，須有診所法遵與執業中醫師的書面或紀錄確認**（涵蓋免責文字、中性用語、PNG 不含個資）。未完成則 13-04 不得派發。

**N6（應改）— `ANATOMY_INIT` 新增的 `caseGroupId` 屬於不受信任的跨視窗輸入。**
clinical-bridge 新增 `caseGroupId` 注入後，應驗證 `postMessage` 的 origin，並以固定格式（例如正規表示式）檢查值，拒絕含 HTML 或過長的字串。目前計畫未提及。
- 建議：13-04 Task 2 加入 origin 白名單與格式驗證，並於 spec 補一條 scenario。

## 最終裁決

### 【退回修訂 (REVISE)】（小幅）

第一輪 15 項的文件修訂已完整落實，openspec 驗證通過，計畫結構合理。剩餘必改項為 **N1、N2、N5**，建議修正 **N3、N4、N6**。N1 與 N2 直接影響 PHI 防護，須先修正。

### 剩餘必改清單
1. **N1**：`caseGroupId` 禁止無鹽雜湊，改為隨機匿名碼或金鑰保護 HMAC；補 spec scenario。
2. **N2**：`clearAll()` 與刪除路徑改為 fail-closed；統一 13-01 與 design 的描述；補對應紅燈測試。
3. **N5**：新增 13-04 前的法遵與中醫師簽核閘門。

### 建議修改（不阻擋 13-01 起跑，但須在對應階段前完成）
4. **N3**：13-04 前核對 TWCM profile URL 與版本。
5. **N4**：13-01 的 `_meta.sources` 附原文連結與取得日期，無法核實者標示「待確認」。
6. **N6**：13-04 前加入 `postMessage` origin 白名單與 `caseGroupId` 格式驗證。

### 注意
- 使用者確認影響清單（`Desktop/AGENTS.md` §1）仍是實際派發前的必要步驟，目前尚未取得。
- 本次為靜態文件審查，未執行 `run_all.py`，也未驗證外部標準的實際內容。

---

**第二輪結論**：修訂後的規劃文件可進入「使用者確認」階段。完成 N1、N2、N5 的文件修正後，即可核准 13-01 起跑；N3、N4、N6 須於各自對應階段前完成。
