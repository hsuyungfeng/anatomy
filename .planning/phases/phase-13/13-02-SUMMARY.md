# Plan 13-02 Summary：舌診互動圖譜、IndexedDB 照片 PHI 防護、脈診矩陣與主頁籤接線

## 做了什麼
1. **建立 `assets/scripts/tcm-media-store.js` (`TcmMediaStore`)**：
   - IndexedDB `anatomy-tcm-media` v1（`tonguePhotos`），透過離屏 `<canvas>` 重繪剝除 EXIF/GPS，丟棄原始檔名，僅以隨機 `mediaId` 索引。
   - 實作 `saveCompressedPhoto`、`getPhotoUrl`、`listPhotosByCaseGroup`、`deletePhoto`、`clearAll`、`gcOrphans`，並在 IndexedDB 不可用時降級為當次記憶體 `ObjectURL`（`persistable: false`）。
2. **建立 `assets/scripts/tcm-tongue-map.js` (`TcmTongueMap`)**：
   - 原生 SVG 舌背 5 大分區互動圖譜，支援 ISO 23961-1 特徵選取、匿名 `caseGroupId` 格式驗證與初複診滑桿對比器。
3. **建立 `assets/scripts/tcm-pulse-matrix.js` (`TcmPulseMatrix`)**：
   - 左右手寸關尺 6 部能量柱狀圖（1–5 格）、生活化比喻，以及可展開之 ISO 23961-2 / ISO 22894 JSON 匯入。
4. **提前接線入口與樣式**：
   - 建立 `assets/scripts/app/app-tcm.js` 基礎骨架（僅新增 `renderTcm*` / `updateTcm*` / `handleTcm*` 方法，未改動既有 92 個原型方法）。
   - 更新 `index.html`、`assets/styles/tcm.css`（`.tcm-sub-tabs` 預設 `display: none`、`.tcm-tab` 無邊框現代分頁樣式、`.system-tabs` 支援換行防裁切）與 `sw.js`（`anatomy-v40`）。

## 修改的檔案
- `assets/scripts/tcm-media-store.js`（新增）
- `assets/scripts/tcm-tongue-map.js`（新增）
- `assets/scripts/tcm-pulse-matrix.js`（新增）
- `assets/scripts/app/app-tcm.js`（新增）
- `assets/styles/tcm.css`（新增）
- `index.html`、`sw.js`、`assets/scripts/record-manager.js`、`doc/tests/phase13_tcm_system_test.py`、`doc/tests/baseline/assets-hash.json`（修改）

## 發現的問題與修正
- 修正 `tcm.css` 中 `.tcm-sub-tabs` 覆蓋 `[hidden]` 導致牙齒系統下顯示中醫子分頁的問題，改為預設 `display: none` 並搭配 `.tcm-sub-tabs--visible`。
- 修正 `RecordManager.clearAll()` 在無 TCM 紀錄時維持同步執行，避免影響既有同步測試。
- 修正舌診 SVG `<text>` 加上 `pointer-events="none"`，避免攔截分區滑鼠點擊。
