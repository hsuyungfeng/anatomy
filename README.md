# 醫療結構化病歷輸入系統（Anatomy）

純靜態前端 PWA（HTML5 / CSS3 / Vanilla ES6+ / 原生 SVG，**零打包工具、零 npm 相依、離線可用**），專為臨床醫師與診所設計的**視覺化結構化病歷標註、病患衛教講解與跨系統對接工具**，可獨立運作或透過 `<iframe>` 與 `DoctorConsultation`（`https://doctor-toolbox.com/DoctorConsultation`）雙向即時整合。

---

## 一、五大臨床結構化系統

| 系統 | 子模式／分頁 | 核心功能 |
| :--- | :--- | :--- |
| **🦷 牙齒系統 (`teeth`)** | 永久齒（32 顆）／乳齒（20 顆） | 互動式 SVG 牙位圖（FDI 編號）、牙面多選（M/O/D/B/L/I）、ICD-10-CM 診斷與參考圖切換 |
| **👁️ 眼睛系統 (`eye`)** | OD（右眼）／OS（左眼） | 22 個眼部結構互動 SVG、縮放平移（`SvgViewport`）、側別防呆與 ICD-10-CM 診斷 |
| **🫀 身體系統 (`body`)** | 正面／背面（男／女輪廓） | 寫實輪廓分區互動 SVG、手術／處置／檢查快捷範本與病灶描述 |
| **✨ 臉部系統 (`face`)** | 醫美微整／外科一般處置 | **醫美微整**：預設雙側鏡像、先多選再批次回填與 Totalizer 劑量加總；**外科處置**：González-Ulloa 10 大區 15 區塊左右防呆單點速記 |
| **🌿 中醫系統 (`tcm`)** | 舌診／脈診／聞問／體質五行／健康藍圖 | **舌診**：5 大分區 SVG ＋ 舌色／舌形／舌苔／絡脈點選<br>**脈診**：左右寸關尺 1–5 格能量柱 ＋ 浮／中／沉 ＋ 常見脈象與生活化比喻<br>**聞問**：6 大分類 31 項精簡十問 ＋ 氣機鬱滯／脾虛濕困／陰虛陽亢／腎陽不足 4 種跨系統連鎖自動偵測<br>**體質五行**：王琦 CCMQ 9 體質雷達圖 ＋ 台灣 BCQ 3 軸 ＋ 陰陽平衡儀 ＋ 五行生剋互動拓樸圖 ＋ 原生 `<dialog>` 問卷<br>**健康藍圖**：三段式現代白話報告、單頁 PNG 匯出、HL7 FHIR R4 Bundle JSON 匯出 |

---

## 二、臨床工具與整合能力

- **病歷／衛教雙模式**：一鍵切換「病歷模式」與「衛教模式」（支援中央放大視窗與畫筆塗鴉層，便於診間直接向病患講解）。
- **HIS / SOAP 一鍵輸出**：自動彙整結構化標註為可貼入 HIS 之中文摘要與英文 SOAP（Objective / Assessment / Plan），並支援帶標註 PNG 截圖匯出。
- **Doctor Toolbox 雙向對接**：完整支援 URL Query（`?mode=embed&system=...&encounterId=...`）與 `window.postMessage` 事件協定（`ANATOMY_READY`、`ANATOMY_INIT`、`ANATOMY_CHANGE`、`ANATOMY_SAVE`、`ANATOMY_CLOSE`），詳細規格請見 [`APIconnect.md`](./APIconnect.md)。
- **多個案空間與離線 PWA**：以 `RecordManager`（`localStorage['medicalRecords']`）為單一資料來源，支援匿名 `encounterId` 隔離、JSON 備份還原、CSV 匯出與 Service Worker 離線快取（目前快取版本：`anatomy-v48`）。
- **Modern Web Guidance 極簡介面**：全面支援 Container Queries（`@container` 自適應全螢幕與嵌入窄側欄）、原生 `<dialog closedby="any">`、深淺色主題切換與中英雙語（`zh` / `en`）。

---

## 三、快速啟動（本機開發）

無需安裝任何前端依賴，直接以靜態伺服器啟動即可：

```bash
python3 -m http.server 8000
```

開啟瀏覽器訪問：`http://localhost:8000/`

### 嵌入模式範例 URL

```text
http://localhost:8000/index.html?mode=embed&system=tcm&encounterId=enc_20261202_001&lang=zh&theme=light
```

> **⚠️ Zero PHI 隱私原則**：嚴禁在 URL Query、Git 或測試資料中寫入任何真實病患姓名、身分證字號、生日或電話；一律使用去識別化 `encounterId` / `caseGroupId`。

---

## 四、專案目錄結構

```text
anatomy/
├── index.html                  # 主入口頁（純靜態 <script> 載入）
├── manifest.json               # PWA Manifest
├── sw.js                       # Service Worker（離線快取與自動升版）
├── APIconnect.md               # DoctorConsultation 雙向對接與 Annotation v2.2 規格
├── AGENTS.md                   # AI 代理與專案開發慣例
├── assets/
│   ├── scripts/
│   │   ├── main.js             # 應用啟動入口
│   │   ├── record-manager.js   # 唯一病歷資料存取層（localStorage['medicalRecords']）
│   │   ├── clinical-bridge.js  # DoctorConsultation postMessage 橋接、快捷範本與 PNG 匯出
│   │   ├── app/                # MedicalRecordApp 領域模組（app-core, tooth, eye, body, face, tcm, modal, records, clinical-edu）
│   │   ├── odontogram.js       # 牙位圖 SVG
│   │   ├── eye-diagram.js      # 眼睛結構 SVG
│   │   ├── body-map.js         # 身體輪廓 SVG
│   │   ├── face-map.js         # 臉部醫美／外科 SVG
│   │   ├── tcm-tongue-map.js   # 中醫舌診互動 SVG
│   │   ├── tcm-pulse-matrix.js # 中醫脈診左右寸關尺矩陣
│   │   ├── tcm-charts.js       # 中醫 SVG 圖表（CCMQ 雷達、BCQ、陰陽、五行）
│   │   ├── tcm-translator.js   # 中醫白話轉譯、三段式藍圖、PNG 與 FHIR R4 Bundle 匯出
│   │   └── tcm-media-store.js  # IndexedDB 媒體儲存與 fail-closed 清理模組
│   └── styles/                 # main.css, tcm.css, modal.css, odontogram.css 等 BEM 樣式
├── data/                       # 系統定義、ICD-10 疾病分類與中醫標準詞庫 JSON
├── openspec/                   # OpenSpec 規格與變更提案（含 add-tcm-record-system）
├── .planning/                  # GSD 開發里程碑、階段計畫與獨立 QA 報告（Phase 1～13）
└── doc/
    ├── tests/                  # Playwright 端到端測試套件與原型方法快照基準
    └── tools/                  # 除錯與校準工具頁
```

---

## 五、自動化測試與維護指令

本專案採用 Playwright 端到端測試（含真實滑鼠點擊、XSS 防護、Service Worker 快取守門與 `MedicalRecordApp` 原型方法快照比對）：

```bash
# 執行全套自動化測試與原型方法快照驗證（目前 93 項測試，0 失敗、0 跳過）
python3 doc/tests/run_all.py --with-snapshot

# 修改靜態資產（HTML/CSS/JS/JSON）後升級 Service Worker 快取版本
python3 doc/tests/bump_cache.py

# 檢查 MedicalRecordApp 原型方法快照差異（刻意修改／新增方法時使用）
python3 doc/tests/snapshot_prototype.py --check
```

---

## 六、安全性與開發規範

- **唯一資料層**：所有病歷讀寫皆須透過 `RecordManager`，禁止在其他檔案直接操作 `localStorage['medicalRecords']`。
- **XSS 防護**：凡插入 `innerHTML` 之動態或使用者輸入文字，一律經過 `escapeHtml()`（`assets/scripts/utils.js`）轉義。
- **跨視窗安全**：`ClinicalBridge` 接收 `postMessage` 強制檢查 `event.origin` 白名單，並以 `/^[A-Za-z0-9_-]{1,64}$/` 驗證 `caseGroupId`。
- **OpenSpec 驗證**：規格變更須通過 `openspec validate <change-id> --strict`。
