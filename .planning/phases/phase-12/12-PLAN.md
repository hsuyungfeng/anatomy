# Phase 12：臉部系統雙子分頁（醫美多選雙側批次 ＋ 外科 10 大區單點防呆）

> 入口檔。本階段採用 Herdr 多 Agent 協作流轉：
> **Planner (`agy` Gemini 4 Neon)** 制定計畫 → **PlanChecker (`Claude`)** 審查核可 → **Executor (`agy` Gemini 3.8 Flash)** 依序執行 → **Tester (`Hermes`)** 端到端驗收並回報結案。
> 專案慣例請先讀根目錄的 `AGENTS.md`。
> 基準確認：進入本階段前 `python3 doc/tests/run_all.py --with-snapshot` 實測結果為 **通過 84、失敗 0、跳過 0**（原型方法 87 個一致）。

## 為什麼要做
Phase 12 初版已將「✨ 臉部系統（Face）」從身體圖獨立出來，但實際診間有兩種截然不同的工作流：
1. **醫美微整（Aesthetic）**：除了中線（額頭、眉間、山根、鼻頭、嘴唇、下巴、雙下巴）外，絕大多數療程皆為**雙側同步施作**，且醫師一次看診常同時針對**多個部位施作不同課程**。每點一區就跳 Modal 會嚴重打斷節奏。
2. **外科／一般處置（Surgical / Clinical）**：撕裂傷縫合、粉瘤切除、拆線、換藥、冷凍、點痣幾乎皆為**單側事件**，不需要醫美等級的 31 個細紋分區，應改採整形外科經典 **González-Ulloa 臉部美學 10 大區（15 個可點區塊）**，強化 **🔴 病患右側 (R) vs 🔵 病患左側 (L)** 防呆與 5 秒單點速記。

| # | 計畫 | 內容 | 需求 |
|---|------|------|------|
| 1 | [12-01-PLAN.md](12-01-PLAN.md) | 遷移並擴充臉部端到端測試（TDD 紅燈，含真實滑鼠點擊） | FACE-01～05 |
| 2 | [12-02-PLAN.md](12-02-PLAN.md) | 子分頁 1：`💉 醫美微整`（預設雙側鏡像、多選批次、Totalizer、RecordManager 單次批次寫入） | FACE-01～03 |
| 3 | [12-03-PLAN.md](12-03-PLAN.md) | 子分頁 2：`🩹 外科／一般處置`（González-Ulloa 10 大區 15 區塊完整規格、單點防呆、全套回歸驗證） | FACE-04～05 |

## 需求編號對照
- **FACE-01**：臉部系統下新增雙子分頁 `💉 醫美微整 (Aesthetic)` 與 `🩹 外科／一般處置 (Surgical)`（僅在 `face` 系統顯示，結構比照 `#teeth-sub-tabs`）。
- **FACE-02**：醫美微整模式預設開啟「🔗 雙側鏡像（Bilateral Mirror ON）」；點擊非中線部位自動同步選取／取消對側，並提供工具列開關切換為「🔓 單側微調（Unilateral）」。
- **FACE-03**：醫美微整模式支援**先複選多個部位**（不彈出 Modal），選完後點「填寫已選 N 區療程」開啟批次視窗，可各區指派不同課程／劑量或一鍵套用同課程，底部即時顯示劑量 Totalizer，透過 `RecordManager.addAnnotationsBatch()` **單次寫入**並於圖上渲染短標籤膠囊。
- **FACE-04**：外科／一般處置子分頁提供精簡 **10 大區（15 個可點區塊）** SVG，保留醒目左右防呆背景與 `◀ 病患右側 (R) / 病患左側 (L) ▶` 標示。
- **FACE-05**：外科子分頁採單側點擊即開 5 秒速記表單（不顯示雙側同步核取方塊），支援中／英雙語、既有病歷編輯／刪除／反向高亮、PNG 匯出與 Doctor Toolbox `ANATOMY_SAVE` 回傳。

## 舊資料相容規則（H）
- Phase 12 初版已存於 `localStorage['medicalRecords']` 的臉部記錄可能缺少 `faceMode` 欄位；**讀取與渲染時一律不改寫舊資料**。
- 推斷規則（集中於 `FaceMap.resolveFaceMode(record)`）：
  1. 若 `record.faceMode` 為 `'aesthetic'` 或 `'surgical'`，直接使用。
  2. 否則若 `String(record.faceRegionId || '').startsWith('face-surg-')`，推斷為 `'surgical'`。
  3. 其餘所有 `face-*` 記錄一律推斷為 `'aesthetic'`。
- 編輯既有記錄與右側點擊反向高亮時，皆依此規則自動切到對應子分頁後再選取或開表單。

## 共同規則（詳見 AGENTS.md）
1. **純靜態零相依**：不引入 npm／pip 套件；新檔案加進 `index.html` 與 `sw.js`。
2. **資料單一來源**：所有病歷僅透過 `RecordManager` 讀寫 `localStorage['medicalRecords']`；批次儲存必須使用 `RecordManager.addAnnotationsBatch()` 單次寫入 `localStorage`。
3. **Zero PHI & XSS**：禁止落地真實病患個資；所有插入 `innerHTML` 的動態文字一律經 `escapeHtml()`。
4. **每份計畫獨立驗證**：凡修改 `assets/`、`data/`、`index.html` 之計畫，當下即執行 `python3 doc/tests/bump_cache.py` 並以 `snapshot_prototype.py --check` 核對差異後再 `--write`。
5. **不 push**：每份計畫完成後撰寫 `12-0N-SUMMARY.md` 並 commit 於工作分支，**不要 push**。
