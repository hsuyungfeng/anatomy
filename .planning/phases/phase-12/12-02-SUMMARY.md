# Phase 12-02 執行總結：醫美微整子分頁、雙側鏡像、多選批次回填與單次寫入

## 執行摘要
依據 `12-02-PLAN.md` 規範與 PlanChecker 審核要求，實作臉部系統子分頁 1（`💉 醫美微整`），完成預設雙側鏡像同步／單側解鎖、先複選多部位後批次回填表單、劑量 Totalizer 即時加總、以及透過 `RecordManager.addAnnotationsBatch()` 達成嚴格單次寫入 `localStorage['medicalRecords']` 與舊資料相容機制。

## 修改檔案清單
1. `assets/scripts/record-manager.js`:
   - 新增 `addAnnotationsBatch(systemId, annotations)`（僅呼叫 1 次 `localStorage.setItem`，並派發 `annotations:batch-added` 事件）。
   - 新增 `getAnnotationById(annotationId)` 輔助方法。
2. `index.html`:
   - 新增 `#face-sub-tabs`（預設 `hidden`，含 `data-face-mode="aesthetic"` 與 `data-face-mode="surgical"`）。
   - 在 `.image-toolbar` 新增醫美工具：`#face-mirror-toggle`（雙側鏡像開關）、`#face-batch-open-btn`（批次填寫按鈕）、`#face-batch-clear-btn`（清空選取按鈕）。
3. `assets/scripts/face-map.js`:
   - 新增 `FaceMap.resolveFaceMode(record)` 實作舊資料相容規則 H。
   - `FaceMap.render(container, options)` 支援 `mode`、`multiSelect`、`bilateralMirror`、`onSelectionChange`，並暴露 `toggleRegionSelection`、`getSelectedRegions`、`clearSelection`、`setMirror`。
4. `assets/scripts/face-procedure-form.js`:
   - 建構子新增 `procUnits` 對照（`botox: U, filler: cc, laser: 發, thread: 條, derm: 次`）。
   - 新增 `generateBatchFormHTML(regions)`、`bindBatchEvents()`、`calculateTotals()`、`getBatchFormData()`、`validateBatchForm()`。
5. `assets/scripts/app/app-face.js`:
   - 串接 `renderFaceMap`、`updateFaceSubTabs`、`handleFaceModeChange`、`handleFaceSelectionChange`、`openFaceBatchModal`、`saveFaceBatchRecords`。
6. `assets/scripts/app/app-core.js`:
   - 初始化臉部狀態（`currentFaceMode`, `faceMirrorEnabled`, `isFaceBatchModal`）。
   - 於 `init()`、`setupEventListeners()` 與 `handleSystemTabClick()` 串接臉部子分頁與工具列按鈕互動。
7. `assets/scripts/app/app-modal.js`:
   - 於儲存按鈕判定：`if (this.currentSystemId === 'face') { this.isFaceBatchModal ? this.saveFaceBatchRecords() : this.saveFaceRecord(); }`。
   - 於 `closeDiseaseModal()` 重設 `this.isFaceBatchModal = false`。
   - 於 `editRecord()` 依 `resolveFaceMode` 自動切換臉部子分頁。
8. `assets/styles/main.css`:
   - 新增 `.face-sub-tabs`、`.face-sub-tabs--visible`、`.face-region.is-multi-selected`、`.face-batch-form`、`#face-batch-totalizer` 等樣式。
9. `assets/scripts/i18n.js`:
   - 新增 `notify.faceBatchSaveSuccess` 繁中與英文語系翻譯。
10. `sw.js` & `doc/tests/baseline/assets-hash.json`:
    - 經 `bump_cache.py` 升版至 `anatomy-v35`。
11. `doc/tests/baseline/prototype-methods.json`:
    - 原型方法快照基準由 87 增加至 92 個方法。

## 原型方法快照比對確認（snapshot_prototype.py --check）
變更方法嚴格限制在計畫列出的範圍內，無任何非預期更動：
```text
新增方法 (5):
  + handleFaceModeChange
  + handleFaceSelectionChange
  + openFaceBatchModal
  + saveFaceBatchRecords
  + updateFaceSubTabs
內容變更方法 (9):
  * closeDiseaseModal
  * editRecord
  * handleSystemTabClick
  * init
  * openFaceModal
  * renderFaceMap
  * saveFaceRecord
  * setupDiseaseModal
  * setupEventListeners
```

## 測試執行結果（附 test_surgical... 預期紅燈輸出）
執行指令：`python3 doc/tests/run_all.py --with-snapshot`
快取版本：`anatomy-v35`

```text
--- 執行 Phase 12 臉部獨立系統測試 ---
[PASS] test_face_subtabs_visibility_and_switch
[PASS] test_aesthetic_bilateral_mirror_and_unlock
[PASS] test_aesthetic_multi_select_batch_and_totalizer
[FAIL] test_surgical_ten_zones_single_click_and_rl_safety
       錯誤訊息: 外科模式預期 15 個可點區塊，實際：31

--- 執行原型方法快照比對 ---
[PASS] 原型方法快照比對完全一致（共 92 個方法）

停止本機測試伺服器...

==================================================
 測試結果: 通過 86, 失敗 1, 跳過 0
==================================================
```

通過數達到 86（既有 83 項 ＋ 12-01 前 3 支新測試全數 PASS），唯一失敗為 12-03 專屬之外科 15 區測試，狀態完全符合預期。

## 下一步
進入 `12-03-PLAN.md`：實作外科 González-Ulloa 10 大區 15 區塊 SVG、單點防呆速記表單、`APIconnect.md` 更新、全套回歸測試驗收與結案。
