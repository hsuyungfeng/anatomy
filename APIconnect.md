# APIconnect.md — Anatomy 與 DoctorConsultation 對接規格

本文件定義 **醫療結構化病歷輸入系統 (`anatomy`)** 與 **Doctor Toolbox 看診介面 (`https://doctor-toolbox.com/DoctorConsultation`)** 及本機 `DrtoolboxLocalServer` 的標準整合介面與資料協定。

---

## 1. 整合定位與架構

`anatomy` 為純靜態前端 PWA（無後端相依），可透過三種方式與 `DoctorConsultation` 或 HIS 輔助介面整合：

1. **Iframe 嵌入模式（推薦）**：於 `DoctorConsultation` 側欄或彈窗嵌入 `anatomy`，透過 `window.postMessage` 進行雙向即時通訊。
2. **獨立視窗模式（Popup）**：透過 `window.open()` 開啟，使用 `window.opener.postMessage` 回傳結果。
3. **剪貼簿 / JSON 匯出模式（免改寫整合）**：醫師於 `anatomy` 點擊「一鍵複製 SOAP / HIS 摘要」或「匯出帶標註圖片」，直接貼入 `DoctorConsultation` 或診所 HIS。

```
┌─────────────────────────────────────────┐
│  DoctorConsultation (Host)              │
│  https://doctor-toolbox.com/...         │
│                                         │
│   1. 載入 iframe (?mode=embed&...)      │
│   2. 收到 ANATOMY_READY                 │
│   3. 送出 ANATOMY_INIT (帶入既有標註)   │
│   4. 收到 ANATOMY_SAVE (JSON+SOAP+圖檔) │
└──────────────────┬──────────────────────┘
                   │ window.postMessage (Origin 白名單驗證)
┌──────────────────▼──────────────────────┐
│  Anatomy (Embedded PWA)                 │
│  牙齒 / 眼睛 / 身體 SVG 解剖標註與衛教  │
└─────────────────────────────────────────┘
```

---

## 2. URL Query 啟動參數

Host 可於載入 `anatomy` URL 時透過 Query String 指定初始狀態：

| 參數 | 允許值 | 預設值 | 說明 |
| :--- | :--- | :--- | :--- |
| `mode` | `standalone` \| `embed` \| `education` | `standalone` | `embed` 會隱藏主頁頭並顯示「回傳至看診」按鈕；`education` 預設開啟衛教教學模式 |
| `system` | `teeth` \| `primary_teeth` \| `eye` \| `body` \| `face` | `teeth` | 啟動時預設顯示的解剖系統 |
| `encounterId` | 字串（英數、`-`、`_`） | `default` | 外部看診單／個案匿名識別碼（對應本機多看診個案空間） |
| `lang` | `zh` \| `en` | `zh` | 介面語言 |
| `theme` | `light` \| `dark` | 依使用者偏好 | 介面主題 |

**範例 URL**：
```text
https://<anatomy-host>/index.html?mode=embed&system=body&encounterId=enc_20261127_001&lang=zh&theme=light
```

> **⚠️ 隱私紅線（Zero PHI）**：嚴禁透過 URL Query 傳遞病患姓名、身分證字號、生日或電話等任何個人識別資訊（PHI）。請一律使用去識別化之 `encounterId`（如看診序號或 UUID），由 Host 端自行關聯病患檔案。

---

## 3. `window.postMessage` 雙向事件協定

### 3.1 安全與 Origin 白名單

雙方於接收 `message` 事件時，**必須**檢查 `event.origin` 與 `payload.source`：
- 允許之正式網域：`https://doctor-toolbox.com`、`https://www.doctor-toolbox.com`
- 允許之本機開發網域：`http://localhost:*`、`http://127.0.0.1:*`
- 所有訊息皆採統一封包格式：

```json
{
  "source": "anatomy-app | doctor-consultation",
  "version": "1.0",
  "type": "ANATOMY_READY | ANATOMY_INIT | ANATOMY_CHANGE | ANATOMY_SAVE | ANATOMY_CLOSE",
  "requestId": "optional-correlation-id",
  "payload": {}
}
```

### 3.2 事件清單

#### (1) `ANATOMY_READY`（Anatomy ➔ Host）
`anatomy` 載入完成並初始化 DOM 與 SVG 後發送。
```json
{
  "source": "anatomy-app",
  "version": "1.0",
  "type": "ANATOMY_READY",
  "payload": {
    "encounterId": "enc_20261127_001",
    "system": "body",
    "mode": "embed",
    "capabilities": ["teeth", "eye", "body", "soap-export", "png-snapshot", "education-mode"]
  }
}
```

#### (2) `ANATOMY_INIT`（Host ➔ Anatomy）
Host 收到 `ANATOMY_READY` 後送出，將既有標註或看診上下文注入 `anatomy`。
```json
{
  "source": "doctor-consultation",
  "version": "1.0",
  "type": "ANATOMY_INIT",
  "payload": {
    "encounterId": "enc_20261127_001",
    "encounterLabel": "門診 #042",
    "system": "teeth",
    "lang": "zh",
    "theme": "light",
    "records": [],
    "presets": {
      "body": [
        {
          "id": "dr_custom_1",
          "labelZh": "粉瘤切除標準流程",
          "labelEn": "Cyst Excision",
          "operationType": "surgery",
          "descZh": "局部麻醉完整切除皮下囊腫並縫合。",
          "notesZh": "7 天後拆線。"
        }
      ]
    }
  }
}
```

#### (3) `ANATOMY_CHANGE`（Anatomy ➔ Host）
使用者新增、編輯或刪除標註時即時發送，方便 Host 同步未存檔狀態或即時預覽。
```json
{
  "source": "anatomy-app",
  "version": "1.0",
  "type": "ANATOMY_CHANGE",
  "payload": {
    "encounterId": "enc_20261127_001",
    "count": 2,
    "summaryText": "...",
    "soap": {
      "objective": "...",
      "assessment": "...",
      "plan": "..."
    }
  }
}
```

#### (4) `ANATOMY_SAVE`（Anatomy ➔ Host）
使用者點擊「回傳至看診」時發送完整結果，供 `DoctorConsultation` 直接寫入 SOAP 欄位與附圖。
```json
{
  "source": "anatomy-app",
  "version": "1.0",
  "type": "ANATOMY_SAVE",
  "payload": {
    "encounterId": "enc_20261127_001",
    "savedAt": "2026-11-27T08:00:00.000Z",
    "records": [
      {
        "annotationId": "uuid-v4",
        "system": "teeth",
        "locationName": "右下第一大臼齒",
        "locationNameEn": "Lower Right First Molar",
        "fdiNumber": "46",
        "toothSurfaces": ["O", "M"],
        "diseases": [
          {
            "id": "dental_caries",
            "icd10": "K02.9",
            "name": "齲齒（蛀牙）",
            "nameEn": "Dental Caries"
          }
        ],
        "treatmentNotes": "建議樹脂填補，追蹤敏感症狀",
        "createdAt": "2026-11-27T07:58:00.000Z",
        "updatedAt": "2026-11-27T07:59:12.000Z"
      }
    ],
    "summaryText": "[牙齒] #46 右下第一大臼齒 (O, M): 齲齒（蛀牙） [K02.9] — 建議樹脂填補，追蹤敏感症狀",
    "soap": {
      "objective": "Dental exam: #46 (Lower Right First Molar, surfaces: O, M) - Dental Caries (K02.9).",
      "assessment": "K02.9 Dental Caries (#46)",
      "plan": "建議樹脂填補，追蹤敏感症狀"
    },
    "snapshot": {
      "format": "png",
      "dataUrl": "data:image/png;base64,..."
    }
  }
}
```

#### (5) `ANATOMY_CLOSE`（Anatomy ➔ Host）
使用者點擊關閉嵌入視窗時通知 Host 關閉 Modal／側欄。

---

## 4. 標準資料 Schema（Annotation v2.1）

所有系統共用扁平標註結構（由 `RecordManager` 統一維護）：

| 欄位 | 型別 | 適用系統 | 說明 |
| :--- | :--- | :--- | :--- |
| `annotationId` | `string` | 全部 | UUID 唯一識別碼 |
| `encounterId` | `string` | 全部 | 所屬看診個案 ID（預設 `'default'`） |
| `system` | `'teeth' \| 'eye' \| 'body' \| 'face'` | 全部 | 系統別（`primary_teeth` 正規化為 `teeth`） |
| `faceMode` | `'aesthetic' \| 'surgical'` | `face` | 臉部子模式（醫美微整或外科一般處置） |
| `locationName` | `string` | 全部 | 結構中文名稱（保留原文儲存） |
| `locationNameEn` | `string` | 全部 | 結構英文名稱 |
| `side` | `'left' \| 'right' \| 'bilateral' \| 'mid'` | `eye`, `body`, `face` | 側別（眼科 OD=right, OS=left, OU=bilateral；臉部 R=right, L=left, Mid=mid） |
| `fdiNumber` | `string \| null` | `teeth` | FDI 牙位編號（如 `'11'`, `'46'`, `'51'`） |
| `toothSurfaces` | `string[]` | `teeth` | 選配，牙面陣列（`M`, `O`, `D`, `B`, `L`, `I`） |
| `structureId` | `string` | `eye` | 眼睛結構 ID（如 `'right-eye-cornea'`） |
| `bodyRegionId` | `string` | `body` | 身體子部位 ID（如 `'forearm-r'`） |
| `faceRegionId` | `string` | `face` | 臉部區域 ID（如 `'face-crows-r'`, `'face-surg-cheek-r'`） |
| `diseases` | `Array<{id, icd10?, name, nameEn?}>` | `teeth`, `eye` | 診斷陣列（附標準 ICD-10-CM 編碼） |
| `operationType` / `procedureType` | `string` | `body`, `face` | 處置類別（`injection`, `laser`, `thread`, `derm`, `surgery`, `other` 等） |
| `dose` | `string \| number` | `face` | 處置劑量數字（如 `20`, `0.5`, `100`） |
| `unit` | `string` | `face` | 劑量單位（`U`, `cc`, `發`, `條`, `次`） |
| `shortTag` | `string` | `face` | 圖上短標記文字（如 `20U`, `0.5cc`, `拆線`） |
| `description` | `string` | `body`, `face` | 身體病灶或臉部處置描述 |
| `treatmentNotes` / `notes` | `string` | 全部 | 療程摘要或醫師備註 |
| `createdAt` / `updatedAt` | `string (ISO 8601)` | 全部 | 建立與最後更新時間 |

---

## 5. DoctorConsultation Host 端整合範例

```javascript
// 在 https://doctor-toolbox.com/DoctorConsultation 中嵌入 anatomy
const ANATOMY_ORIGIN = 'https://your-anatomy-host.example.com';
const iframe = document.getElementById('anatomy-iframe');

window.addEventListener('message', (event) => {
  if (event.origin !== ANATOMY_ORIGIN) return;
  const msg = event.data;
  if (!msg || msg.source !== 'anatomy-app') return;

  switch (msg.type) {
    case 'ANATOMY_READY':
      iframe.contentWindow.postMessage({
        source: 'doctor-consultation',
        version: '1.0',
        type: 'ANATOMY_INIT',
        payload: {
          encounterId: currentEncounter.id,
          encounterLabel: currentEncounter.anonymousLabel,
          system: 'body',
          lang: 'zh',
          records: currentEncounter.anatomyRecords || []
        }
      }, ANATOMY_ORIGIN);
      break;

    case 'ANATOMY_SAVE':
      // 將結構化標註、SOAP 段落與截圖併入目前看診紀錄
      appendToSoapObjective(msg.payload.soap.objective);
      appendToSoapAssessment(msg.payload.soap.assessment);
      saveAnatomyPayload(msg.payload.encounterId, msg.payload.records, msg.payload.snapshot);
      closeAnatomyModal();
      break;

    case 'ANATOMY_CLOSE':
      closeAnatomyModal();
      break;
  }
});
```

---

## 6. 本機 `DrtoolboxLocalServer` 後端對接建議（未來擴充）

若未來需要將 `anatomy` 資料同步至本機 `DrtoolboxLocalServer`，建議新增以下無狀態 REST 端點（僅傳遞去識別化 `encounterId`）：

- `POST /api/anatomy/encounters/<encounterId>/annotations`
  - Request Body：同 `ANATOMY_SAVE` 的 `payload`（JSON）。
  - Response：`{ "ok": true, "savedCount": 2, "updatedAt": "..." }`
- `GET /api/anatomy/encounters/<encounterId>/annotations`
  - Response：`{ "encounterId": "...", "records": [...] }`

---

## 7. 版本歷史

- **v1.1 (2026-11-27)**：擴充 Phase 12 臉部獨立系統規格，新增 `system=face`、`faceMode`（醫美微整 `aesthetic` vs 外科小處置 `surgical`）、`faceRegionId`、`dose`/`unit` 與 `shortTag` 規格。
- **v1.0 (2026-11-27)**：初版規格，定義 URL 啟動參數、`postMessage` 雙向協定、Annotation v2.1 Schema（含 ICD-10-CM、牙面、SOAP 摘要與圖片快照）與 Zero PHI 安全邊界。


## Phase 13 中醫系統（TCM System）對接補充
- `ANATOMY_READY.payload.capabilities` 新增 `"tcm"` 與 `"tcm-blueprint-report"`。
- `ANATOMY_INIT.payload.caseGroupId`（選配）：僅接受符合 `/^[A-Za-z0-9_-]{1,64}$/` 之匿名跨訪次碼，且須通過 `event.origin` 白名單驗證；不符即拒絕。
- `ANATOMY_SAVE` 支援輸出中醫結構化 SOAP 與 Zero-PHI 藍圖 PNG 快照。
