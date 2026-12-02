# Technical Design: 中醫結構化病歷與自費健康藍圖系統（TCM System）

## 1. Context & Constraints
- **開發分支**：獨立分支 `feat/phase-13-tcm`（自 `feat/phase-11-clinical-education` 切出；完成後僅 commit 不 push）。
- **純靜態 PWA 架構**：無打包工具、無 npm/pip 相依套件、使用傳統 `<script>` 載入並同步更新 `sw.js` `ASSETS_TO_CACHE` 與 `CACHE_NAME`。
- **單一資料來源**：結構化病歷一律經由 `RecordManager` 讀寫 `localStorage['medicalRecords']`（扁平標註陣列，以 `system: 'tcm'` 與 `tcmDomain` 區分）。
- **安全性與隱私（Zero PHI — 含醫療影像 PHI）**：
  - 所有插入 `innerHTML` 之動態／使用者文字必須經過 `escapeHtml()`。
  - URL Query、localStorage、IndexedDB 嚴禁儲存病患姓名、身分證字號、生日、電話或原始照片檔名。
  - **舌象照片屬醫療影像 PHI**：上傳／拍照時強制經離屏 `<canvas>` 重新繪製編碼以**剝除所有 EXIF／GPS／裝置中繼資料**；嚴禁以 Base64 寫入 `localStorage['medicalRecords']`。
- **嚴禁重複方法名**：`app-tcm.js` 透過 `defineAppMethods({...})` 註冊至 `MedicalRecordApp.prototype`，僅允許新增 `tcm*`、`renderTcm*`、`handleTcm*`、`updateTcm*` 前綴方法，不得改動既有 92 個原型方法之雜湊。

## 2. Architecture & Data Flow

### 2.1 `encounterId` 與 `caseGroupId` 生命週期定義
為解決跨訪次「初診 vs. 複診」對比需求且維持 Zero PHI：
- **`encounterId`（單次就診識別碼）**：每次看診唯一（如 `enc_20261202_001`），用於隔離當次病歷與 `DoctorConsultation` 單次看診同步。
- **`caseGroupId`（跨訪次匿名個案分組碼）**：用於串聯同一匿名患者之初診與多次複診（舌象照片對比、體質雷達前後疊圖）：
  - **Host 注入優先（嚴格驗證與防窮舉）**：若 `ANATOMY_INIT` 帶入匿名 `caseGroupId`，Host 端**僅允許使用隨機不可逆匿名編號（如 UUID/隨機碼）或後端金鑰保護之 HMAC（金鑰嚴禁置於前端）**；**明文禁止**對台灣身分證字號、病歷號、電話等低熵個資做無鹽（unsalted）雜湊。`clinical-bridge.js` 接收時須先驗證 `event.origin` 白名單，再以 `/^[A-Za-z0-9_-]{1,64}$/` 驗證格式，不符者直接拒絕並記錄 `console.warn`。
  - **本機指派**：獨立開啟時，醫師可於中醫工具列輸入或一鍵產生隨機匿名個案碼（如 `CASE-8F2A`，須符合 `/^[A-Za-z0-9_-]{1,64}$/`）；若未填寫則預設等於 `encounterId`（僅限單次就診範圍，不跨個案混雜）。

### 2.2 舌象照片儲存、Fail-Closed 級聯清除、孤兒 GC 與降級策略（`TcmMediaStore`）
- **IndexedDB 結構**：DB `anatomy-tcm-media` v1，objectStore `tonguePhotos`（`keyPath: 'mediaId'`，索引 `caseGroupId`、`encounterId`）。
- **寫入流程**：`saveCompressedPhoto(fileOrBlob, meta)` → 離屏 `<canvas>` 重繪（最長邊 ≤ 1200px，JPEG/WebP 0.82，自動剝除 EXIF/GPS）→ 生成隨機 `mediaId`（不保存原始檔名）→ 存入 IndexedDB。
- **Fail-Closed 級聯刪除與孤兒 GC**：
  - `RecordManager.clearAll()`：採 **fail-closed** 策略。若偵測到既有紀錄含 `tcm` 媒體引用或 `TcmMediaStore` 應就緒卻缺失／清除失敗，**不得靜默略過**：須回傳 `{ ok: false, mediaCleared: false }` 並於 UI 明確阻擋或警示「舌象照片未能清除，請重新整理後再試」，避免醫療影像 PHI 殘留。
  - 單筆標註刪除：檢查剩餘 `medicalRecords` 是否仍有其他紀錄引用該 `mediaId`，若無引用則必須呼叫 `TcmMediaStore.deletePhoto(mediaId)`；若 `TcmMediaStore` 缺失或失敗則回報錯誤提示。
  - 啟動／匯入還原後 GC：提供 `TcmMediaStore.gcOrphans(referencedMediaIds)` 清理任何無引用的孤兒 Blob。
  - **`backupAllData()` 邊界**：僅備份結構化 JSON（不含影像二進位），還原時若本地無對應 `mediaId` 則於 UI 顯示「本機無此影像檔（需重新匯入）」而非報錯。
- **IndexedDB 不可用之降級行為（如無痕模式／權限封鎖）**：
  - 降級為當次記憶體暫存（`Map<tempId, ObjectURL>`）供即時預覽與 PNG 匯出。
  - UI 顯示明確提示橫幅：「瀏覽器限制模式：舌象照片僅供本次預覽與匯出，重新整理後將自動清除」。
  - **嚴禁將記憶體 `tempId` 寫入 `localStorage['medicalRecords']`**（`mediaRef` 設為 `null`），避免重新整理後出現懸空 `mediaId`。

### 2.3 臨床標準來源、版本標註與醫療合規邊界
所有 `data/tcm-*.json` 頂層必含 `_meta` 物件，明確記錄標準版本與出處：
- `data/tcm-terminology.json`：ISO 23961-1:2021（舌診）、ISO 23961-2:2021（脈診八要素）、ISO 22894:2020（MFER 脈波格式）、WHO ICD-11 MMS Chapter 26 (TM1, 2022+)。
- `data/tcm-constitution-ccmq.json`：王琦九種體質 CCMQ（中華中醫藥學會標準 ZYYXH/T157-2009，0–100 轉化分公式）、台灣 BCQ 體質問卷（蘇奕彰教授團隊／Taiwan Biobank 驗證架構：陽虛／陰虛／痰瘀）。
- `data/tcm-translation-rules.json`：四大專科（全方位健管與抗衰調理、睡眠與自律神經調理、體重與代謝管理、備孕與婦科調理）之溫和衛教轉譯範本。
- **醫療法遵與免責標示**：
  - UI 判讀區與三段式報告頁尾固定顯示：「本評估與健康藍圖為臨床衛教輔助參考，實際診斷與治療方針請依執業中醫師專業判斷為準。」
  - 預設患者端文案採用中性健康衛教用語（避免「保證療效、體雕」等醫療廣告敏感詞），並確保匯出之 PNG 圖卡預設 Zero PHI（不含病患姓名／身分證／生日）。

### 2.4 FHIR TWCM IG 匯出與可測結構規範
`TcmTranslator.exportFhirBundle(records)` 輸出符合 HL7 FHIR R4 架構之 JSON Bundle（13-04 動工前須核對衛福部官方 TWCM IG canonical URL 與版本號；若官方尚未公告特定子資源 URL，則明確標註為本地預留 Profile URI `urn:anatomy:tcm:profile:*` 並於 `13-04-SUMMARY.md` 記錄）：
- `resourceType: "Bundle"`, `type: "collection"`, `timestamp: <ISO8601>`
- 四診條目映射為 `Observation`：
  - `meta.profile`: 核對後之官方 TWCM IG Profile URL 或本地預留 `["urn:anatomy:tcm:profile:Observation-tcm-four-diagnosis"]`
  - `status: "final"`, `category[0].coding[0].code: "exam"`
  - `code.coding`: 綁定 ISO 23961-1/2 或本地 TWCM CodeSystem URI
- 辨證證候映射為 `Condition`：
  - `meta.profile`: 核對後之官方 TWCM IG Profile URL 或本地預留 `["urn:anatomy:tcm:profile:Condition-tcm-pattern"]`
  - `code.coding`: 綁定 WHO ICD-11 TM1 URI (`http://id.who.int/icd/release/11/mms`)
- **測試驗證方式**：自動化測試（TCM-06）驗證 Bundle JSON 結構、必填欄位、Profile URI 與 CodeSystem URI 完整度；完整 HL7 FHIR Validator CLI 檢核列為外部選配 QA 步驟。

## 3. Risks & Mitigations
| 風險 | 緩解措施 |
| :--- | :--- |
| 舌象照片殘留或撐爆 `localStorage` | 強制走 IndexedDB＋Canvas 去 EXIF 重繪；`clearAll()`／刪除級聯清除＋孤兒 GC；無痕模式不寫入懸空 `mediaId` |
| `app-tcm.js` 意外覆蓋既有方法 | 嚴格前綴命名＋於 `13-04-SUMMARY.md` 附上 `snapshot_prototype.py --check` 完整 diff 證明既有 92 方法雜湊未變 |
| 既有 `console.log` 造成驗收誤判 | 驗收檢查限定於本次 `git diff` 新增行不得含 `console.log` |
| 報告列印或 PNG 輸出發生 XSS 注入 | 全部輸出字串經 `escapeHtml()` 或 `textContent`，並納入自動化 XSS 測試場景 |
