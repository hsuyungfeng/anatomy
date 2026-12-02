# Roadmap: 牙科解剖學習與診斷系統

**Created:** 2026-02-25
**Profile:** quick | yolo | balanced

## Phase 1: 數據導出系統

**Goal:** 實現病歷數據導出功能

**Requirements:**
- [ ] EXP-01: 導出為 PDF 格式報告
- [ ] EXP-02: 導出為 CSV 格式
- [ ] EXP-03: 結構化醫療報告模板

**Success Criteria:**
1. 用戶可以導出完整病歷為 PDF
2. 用戶可以導出數據為 CSV
3. 導出包含患者信息、疾病記錄、時間軸

---

## Phase 2: 數據分析儀表板

**Goal:** 提供病歷數據統計與可視化

**Requirements:**
- [ ] STAT-01: 疾病發生頻率統計
- [ ] STAT-02: 按時間範圍篩選分析
- [ ] STAT-03: 圖表化展示 (長條圖、圓餅圖)

**Success Criteria:**
1. 顯示疾病分佈統計
2. 支援時間範圍篩選
3. 視覺化圖表正確渲染

---

## Phase 3: 用戶權限管理

~~**Goal:** 添加用戶認證與權限控制~~

~~**Requirements:**
- [ ] AUTH-01: 用戶登入/註冊
- [ ] AUTH-02: 患者資料隔離
- [ ] AUTH-03: 數據加密存儲~~

~~**Success Criteria:**
1. 用戶可以創建帳戶
2. 各用戶只能訪問自己的病歷
3. 敏感數據加密存儲~~

**狀態:** 不需要（單機使用）

---

## Phase 4: 程式碼品質改善

**Goal:** 降低維護成本、修補安全弱點、建立自動化測試安全網

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Status:** ✓ Complete（2026-09-27，合併於 c7446ac，經 Claude Code 審查通過）

**Plans:** 4 plans（依序執行）
- [x] 4-01-PLAN.md — 冒煙測試與原型方法快照基準（IMP-04）
- [x] 4-02-PLAN.md — 根目錄雜檔移至 doc/（IMP-02）
- [x] 4-03-PLAN.md — main.js 拆分為 app/ 模組（IMP-01）
- [x] 4-04-PLAN.md — 儲存型 XSS 修復（IMP-03）

**Success Criteria:**
1. `python3 doc/tests/run_all.py --with-snapshot` 全部通過
2. 根目錄只剩產品檔案
3. main.js < 30 行，app/*.js 每檔 < 800 行
4. XSS payload 存進病歷後只會顯示成文字

---

## Phase 5: 病歷流程 Bug 修復

**Goal:** 修復 Phase 4 審查時發現的病歷儲存／顯示問題與 OCR 例外

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Root cause:** 新增身體系統時，以身體專用版本覆蓋了三系統共用的 saveDiseaseAnnotation / filterRecordsBySystem / loadAndDisplayRecords

**Status:** ✓ Complete（2026-09-27，經 Claude Code 審查通過：TDD 驗證修復前 7 項失敗、修復後 14/14 通過）

**Plans:** 2 plans（依序執行）
- [x] 5-01-PLAN.md — 恢復通用病歷流程（FIX-01～03）
- [x] 5-02-PLAN.md — OCR Object.forEach 修正（FIX-04）

**Success Criteria:**
1. 三個系統都能新增病歷，切換分頁、重新整理後記錄仍在且不混雜
2. `run_all.py --with-snapshot` 0 失敗、0 跳過
3. `grep -rn "Object.forEach" assets/` 沒有結果

---

## Phase 6: 病歷儲存整併

**Goal:** 將 recordManager（anatomy-record-*）與 localStorage['medicalRecords'] 整併為單一資料來源

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Design:** medicalRecords（扁平標註陣列）為唯一來源；RecordManager 為唯一存取層，並提供唯讀巢狀檢視給匯出／統計／PDF 使用；首次載入自動遷移舊資料並保留備份

**Status:** ✓ Complete（2026-09-27，經 Claude Code 審查：追加 6-03 修補 3 個資料安全問題後通過，28/28 測試、真實遷移演練一致）

**Plans:** 3 plans（依序執行）
- [x] 6-01-PLAN.md — 整併行為的端到端測試（TDD 紅燈）
- [x] 6-02-PLAN.md — RecordManager 改寫、遷移、呼叫端改用單一儲存（STORE-01～04）
- [x] 6-03-PLAN.md — 審查追加：還原無效檔不清空、遷移失敗不刪舊資料、無 system 記錄歸類一致

**Success Criteria:**
1. 病歷資料只在 record-manager.js 讀寫
2. 清單、圖上標記、統計、備份、清除全部看到同一份資料
3. 重新整理不會新增 localStorage key，也不會讓標記消失
4. 舊資料自動遷移且不遺失；`run_all.py --with-snapshot` 0 失敗、0 跳過

---

## Phase 7: PWA 更新修正、清單顯示修正、CI

**Goal:** 讓程式碼更新真的送到使用者手上、離線可用；修正清單顯示；建立 CI

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Why urgent:** sw.js 為 cache-first，CACHE_NAME 自 Phase 4 後未升版，Phase 5／6 的修正可能從未送達已開過網站的瀏覽器

**Status:** ✓ Complete（2026-09-27，經 Claude Code 審查：35/35 測試、舊版 SW v2 → v4 升級演練通過）

**Plans:** 3 plans（依序執行）
- [x] 7-01-PLAN.md — Service Worker 策略與快取版本守門（PWA-01～03）
- [x] 7-02-PLAN.md — 清單側別標籤與重複名稱（UI-01～02）
- [x] 7-03-PLAN.md — GitHub Actions CI（CI-01）

---

## Phase 8: 牙齒系統改用結構化 SVG 牙位圖

**Goal:** 以可點擊的 SVG 牙位圖取代點陣圖座標辨識，從根本解決「無法自動識別牙齒位置」

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Design:** 原型 doc/prototypes/odontogram/（使用者已確認）；SVG 為主，點陣圖保留為只能看的參考圖；只動牙齒系統，眼睛、身體之後比照辦理

**Status:** ✓ Complete（2026-09-27，經 Claude Code 審查：44/44 測試；52 顆牙在多種縮放與手機寬度下 100% 辨識；舊病歷標示演練通過）

**Plans:** 3 plans（依序執行）
- [x] 8-01-PLAN.md — 端到端測試（TDD 紅燈，含螢幕縮放 1／1.25／2）
- [x] 8-02-PLAN.md — 牙位圖模組、整合、病歷標示、參考圖切換（SVG-01～04）
- [x] 8-03-PLAN.md — 移除牙齒座標辨識死碼（SVG-05）

**Success Criteria:**
1. 52 顆牙（永久 32＋乳牙 20）點擊辨識 100% 正確，與螢幕縮放無關
2. 病歷標示在牙位圖上，重新整理與舊記錄都正確
3. 眼睛、身體系統行為不變；`run_all.py --with-snapshot` 0 失敗、0 跳過

---

## Phase 9: 眼睛與身體改用結構化 SVG

**Goal:** 眼睛、身體比照牙齒改用可點擊 SVG 結構圖，並相容所有舊記錄；修正 Phase 8 留下的介面小問題

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Design:** 原型 doc/prototypes/（使用者已確認：眼睛剖面圖保留 5 個新結構；身體寫實輪廓版）；舊記錄 ID 讀取時對應、不改寫

**Status:** ✓ Complete（2026-09-27，經 Claude Code 審查：63/63 測試；滑鼠實測眼睛 60、身體 165 個可點元素全部正確；舊版程式碼產生的舊記錄與三套歷史命名對應正確且未改寫。合併後另修正語言切換清除按鈕圖示的舊 bug）

**Plans:** 5 plans（依序執行）
- [x] 9-01-PLAN.md — 端到端測試（TDD 紅燈）
- [x] 9-02-PLAN.md — 縮放平移、通用參考圖、舊記錄 ID 對應
- [x] 9-03-PLAN.md — 眼睛整合
- [x] 9-04-PLAN.md — 身體整合
- [x] 9-05-PLAN.md — 介面小問題與死碼清理

**Success Criteria:**
1. 眼睛 22 個結構（OD／OS）、身體所有子部位（正背面、男女）點擊辨識 100% 正確
2. 三套身體舊命名、三種眼睛舊格式的記錄都正確標示，資料不被改寫
3. 臉部小部位放大後可點；5 個介面小問題修正；`run_all.py --with-snapshot` 0 失敗、0 跳過

---

## Phase 10: 版面、時間戳與英文介面修正

**Goal:** 修正常見解析度下工具列被裁切的問題；更新說明文字；處理缺少的時間；補齊英文介面

**Executor:** Antigravity (agy)，完成後由 Claude Code 審查

**Status:** ✓ Complete（2026-09-28，經 Claude Code 審查：73/73 測試；另測 5 種螢幕大小工具列皆可點；英文模式剩餘中文 68 → 0。合併後另修正切換語言重設縮放／選取、大區域英文名稱、關閉按鈕符號）

**Plans:** 3 plans（依序執行）
- [x] 10-01-PLAN.md — 測試（TDD 紅燈）
- [x] 10-02-PLAN.md — 版面、說明文字、時間戳（POL-01～03）
- [x] 10-03-PLAN.md — 英文介面（POL-04）

**Success Criteria:**
1. 四種常見視窗大小下，三個系統的工具列控制項都能點到
2. 英文模式下除已存病歷內容外沒有中文
3. `run_all.py --with-snapshot` 0 失敗、0 跳過

---

## Milestone v1.0 Coverage

| Phase | Requirements | Status |
|-------|--------------|--------|
| (existing) | 牙齒/眼睛/身體系統 | ✓ Complete |
| 1 | 數據導出 | ✓ Complete |
| 2 | 數據分析 | ✓ Complete |
| 3 | 用戶權限 | ✗ Not Needed |
| 4 | 程式碼品質改善 | ✓ Complete |
| 5 | 病歷流程 Bug 修復 | ✓ Complete |
| 6 | 病歷儲存整併 | ✓ Complete |
| 7 | PWA 更新／清單顯示／CI | ✓ Complete |
| 8 | 牙齒 SVG 牙位圖 | ✓ Complete |
| 9 | 眼睛、身體 SVG | ✓ Complete |
| 10 | 版面／時間戳／英文介面 | ✓ Complete |

**Milestone:** Complete ✓


---

## Phase 11: 臨床實戰工具、衛教模式與 DoctorConsultation 對接

**Goal:** 清理技術債、精簡現代化 UI（Popover/Container Queries）、新增多個案與 HIS/SOAP 摘要、ICD-10-CM 補齊、自訂與 Host 快捷範本、衛教中央放大視窗與畫筆、以及 `APIconnect.md` 對接規格。

**Status:** ✓ Complete（2026-11-27，於分支 `feat/phase-11-clinical-education`，84/84 測試通過）

---

## Phase 12: 臉部系統雙子分頁（醫美多選雙側批次 ＋ 外科 10 大區單點防呆）

**Goal:** 比照牙齒系統雙子分頁，在「✨ 臉部系統」下拆分 `💉 醫美微整 (Aesthetic)`（預設雙側鏡像、先多選再批次填寫不同課程與 Totalizer）與 `🩹 外科／一般處置 (Surgical)`（González-Ulloa 精簡 10 大區、單側左右防呆 5 秒速記）。

**Workflow:** Herdr Multi-Agent Orchestration — Planner (`agy` Gemini 4 Neon) → PlanChecker (`Claude`) → Executor (`agy` Gemini 3.8 Flash) → Tester (`Hermes`)

**Status:** ✓ Complete（2026-11-27，經 PlanChecker Claude 核准、Executor Gemini 3.8 Flash 實作、Tester Hermes 獨立驗收 87/87 通過）

**Plans:** 3 plans（依序執行）
- [x] 12-01-PLAN.md — 臉部雙子分頁端到端測試（TDD 紅燈，FACE-01～05）
- [x] 12-02-PLAN.md — 子分頁 1：醫美微整（預設雙側鏡像、多部位批次回填、Totalizer）
- [x] 12-03-PLAN.md — 子分頁 2：外科／一般處置 10 大區、收尾與全套回歸驗證

---

## Phase 13: 高額自費中醫結構化病歷與健康藍圖系統（TCM System）

**Goal:** 新增第五大系統「🌿 中醫系統（`system: 'tcm'`）」，整合四診視覺化（舌診互動分區＋IndexedDB 初複診照片對比、脈診三部九候能量柱＋ISO 23961-2／22894、聞問十問連鎖反應）、雙軌體質評估（王琦 CCMQ 9 體質雷達圖＋台灣 BCQ 3 軸）、陰陽平衡儀、五行生剋圖，以及去焦慮轉譯引擎與三段式自費健康藍圖報告（A4 列印／PDF ＋ LINE 單頁 PNG 圖卡 ＋ HL7 FHIR TWCM IG 匯出）。

**OpenSpec Change ID:** `add-tcm-record-system`

**Workflow:** Herdr Multi-Agent Orchestration — Planner (`agy` Gemini 4 Neon) → PlanChecker (`Claude`) → Executor (`agy` Gemini 3.8 Flash) → Tester (`Hermes`)

**Status:** ✓ Complete（2026-12-02，分支 `feat/phase-13-tcm`，經 PlanChecker Claude 雙輪審查、Executor Gemini 3.8 Flash 實作與 F-1/F-2/F-3 修復、Tester Hermes 三輪獨立實機驗收 93/93 通過並簽核 Mission Complete）

**Plans:** 4 plans（依序執行）
- [x] 13-01-PLAN.md — TDD 紅燈測試套件、三大結構化詞庫 JSON 與 RecordManager 擴充（TCM-01～06）
- [x] 13-02-PLAN.md — 舌診互動圖譜、IndexedDB 照片對比與脈診三部九候
- [x] 13-03-PLAN.md — 聞問連鎖反應、CCMQ 9 體質雷達、BCQ 3 軸、陰陽五行與主頁籤整合
- [x] 13-04-PLAN.md — 去焦慮轉譯引擎、三段式藍圖報告、FHIR／ClinicalBridge 與全套驗收
