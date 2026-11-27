# Phase 12-03 執行總結：外科 10 大區 15 區塊 SVG、單點防呆速記、APIconnect 更新與全套驗收

## 執行摘要
依據 `12-03-PLAN.md` 規範，落實臉部子分頁 2（`🩹 外科／一般處置`）：完成整形外科經典 González-Ulloa 10 大區（15 個獨立可點區塊）SVG 向量渲染、單側點擊即開 5 秒速記表單（隱藏雙側同步）、右側病歷點擊反向切換子分頁高亮定位、`RecordManager` 摘要支援 `faceMode`/`dose`/`unit`/`shortTag`，以及同步更新 `APIconnect.md` 對接 Schema。全套測試 87 項全數通過、0 失敗、0 跳過，原型方法快照比對 92 個方法完全一致。

## 修改檔案清單
1. `assets/scripts/face-map.js`:
   - 定義並註冊 `SURGICAL_REGIONS` 15 區塊陣列（各區塊 pair 均為 `null`，涵蓋額部、雙側太陽穴、雙側眼周、鼻部、雙側臉頰、唇部、下巴、雙側下顎、雙側耳、頸部）。
   - `render()` 依據當前 `mode === 'surgical'` 渲染 15 個大區塊 SVG（點擊直接單選），標記膠囊渲染加上 `'data-region'` 標籤。
2. `assets/scripts/face-procedure-form.js`:
   - `generateFormHTML(region, options)` 當 `isSurgical` 時隱藏 `#face-sync-bilateral` 並預設選中 `surgery`（小手術）。
   - 支援 `#face-short-tag-input` 與 `#notes` 雙向綁定與驗證。
3. `assets/scripts/app/app-face.js`:
   - `refreshFaceMapRecords()` 依 `FaceMap.resolveFaceMode(r)` 僅渲染與當前 `currentFaceMode` 一致之短標籤膠囊。
4. `assets/scripts/app/app-modal.js`:
   - `openDiseaseModal()` 傳入當前 `currentFaceMode` 予表單生成器。
5. `assets/scripts/app/app-records.js`:
   - `highlightRecordOnDiagram(record)` 點選臉部病歷時，若記錄之所屬子分頁模式與當前不同，自動觸發 `handleFaceModeChange` 切換後再選取閃爍高亮。
6. `assets/scripts/record-manager.js`:
   - `generateClinicalSummary()` 與 `generateSoapSummary()` 擴充支援臉部 `faceMode`、`dose`/`unit` 與 `shortTag` 輸出。
7. `index.html` & `assets/styles/main.css`:
   - 修正臉部子分頁按鈕 class 避免與 `.teeth-tab` 混淆觸發非預期牙位切換，更新樣式並將快取升版至 `anatomy-v37`。
8. `APIconnect.md`:
   - 擴充 URL Query `system` 支援 `face`；Schema 新增 `faceMode`、`faceRegionId`、`dose`、`unit`、`shortTag` 說明與版本歷史 v1.1。
9. `doc/tests/baseline/assets-hash.json` & `doc/tests/baseline/prototype-methods.json`:
   - 快取雜湊與原型方法基準檔（共 92 個方法）同步更新。

## 原型方法快照比對確認（snapshot_prototype.py --check）
```text
[PASS] 原型方法快照比對完全一致（共 92 個方法）
```

## 全套自動化回歸測試結果
執行指令：`python3 doc/tests/run_all.py --with-snapshot`
快取版本：`anatomy-v37`

```text
==================================================
 醫療病歷系統 — Phase 4 自動化測試
==================================================
啟動本機測試伺服器...
測試伺服器就緒: http://127.0.0.1:8765

--- 執行冒煙測試 ---
[PASS] test_page_loads_without_errors
[PASS] test_switch_systems
[PASS] test_records_render_from_storage
[PASS] test_theme_toggle

--- 執行工具頁載入測試 ---
[PASS] test_tools_load_without_404_or_errors

--- 執行 XSS 安全性測試 ---
[PASS] test_stored_xss_records
[PASS] test_notification_xss

--- 執行病歷流程端到端測試 ---
[PASS] test_save_teeth_record
[PASS] test_save_eye_record
[PASS] test_save_body_operation
[PASS] test_records_isolated_per_system
[PASS] test_records_persist_after_reload

--- 執行 Phase 6 儲存整併測試 ---
[PASS] test_no_storage_growth_on_reload
[PASS] test_markers_persist_after_reload
[PASS] test_backup_contains_saved_record
[PASS] test_restore_v2_shows_in_list
[PASS] test_restore_v1_legacy_backup
[PASS] test_clear_all_clears_list
[PASS] test_statistics_match_list
[PASS] test_migrate_legacy_keys
[PASS] test_single_write_per_save
[PASS] test_export_csv_contains_saved

--- 執行 Phase 6-03 儲存安全與資料一致性測試 ---
[PASS] test_restore_invalid_content_keeps_data
[PASS] test_restore_empty_backup_replaces
[PASS] test_migration_write_failure_keeps_legacy_keys
[PASS] test_view_classifies_records_without_system

--- 執行 Phase 7-01 Service Worker 離線與更新測試 ---
[PASS] test_precache_covers_index_assets
[PASS] test_offline_reload_works
[PASS] test_code_update_reaches_client

--- 執行 Phase 7-01 快取版本守門測試 ---
[PASS] test_cache_name_bumped_when_assets_change

--- 執行放大後滑鼠點擊測試 ---
[PASS] test_mouse_click_opens_modal_when_zoomed
[PASS] test_drag_still_does_not_open_modal

--- 執行語言切換保留按鈕結構測試 ---
[PASS] test_icon_buttons_keep_icons
[PASS] test_language_switch_preserves_structure
[PASS] test_text_only_elements_still_translate
[PASS] test_language_switch_keeps_zoom_and_selection
[PASS] test_region_level_body_name_in_english
[PASS] test_close_button_keeps_symbol

--- 執行 Phase 7-02 病歷清單標籤與重複名稱測試 ---
[PASS] test_body_side_label
[PASS] test_eye_side_label
[PASS] test_location_name_not_repeated

--- 執行 Phase 8-01 結構化 SVG 牙位圖端到端測試 ---
[PASS] test_teeth_view_is_svg
[PASS] test_primary_view
[PASS] test_every_tooth_opens_correct_modal
[PASS] test_save_via_odontogram
[PASS] test_marker_persists_after_reload
[PASS] test_legacy_record_marker
[PASS] test_keyboard_opens_modal
[PASS] test_reference_image_toggle
[PASS] test_other_systems_hide_odontogram

--- 執行 Phase 9-01 眼睛 SVG 結構圖端到端測試 ---
[PASS] test_eye_view_is_svg
[PASS] test_every_eye_structure_opens_modal
[PASS] test_save_eye_record
[PASS] test_new_structure_saves

--- 執行 Phase 9-01 身體寫實輪廓 SVG 端到端測試 ---
[PASS] test_body_view_is_svg
[PASS] test_every_body_region_opens_modal
[PASS] test_save_body_operation

--- 執行 Phase 9-01 舊記錄 ID 對應端到端測試 ---
[PASS] test_eye_legacy_ids
[PASS] test_body_legacy_ids
[PASS] test_legacy_records_unchanged

--- 執行 Phase 9-02 舊記錄 ID 對應單元測試 ---
[PASS] test_anatomy_mapping_unit

--- 執行 Phase 9-01 SVG 視口縮放與平移測試 ---
[PASS] test_zoom_changes_viewbox
[PASS] test_face_target_size_after_zoom
[PASS] test_drag_pan_does_not_click

--- 執行 Phase 9-01 介面細節與體驗優化測試 ---
[PASS] test_teeth_subtabs_visible_on_load
[PASS] test_save_notification_text
[PASS] test_zoom_buttons_work_in_svg
[PASS] test_dark_mode_record_cards
[PASS] test_eye_list_no_duplicate_side

--- 執行 Phase 10-01 版面與顯示測試 ---
[PASS] test_toolbar_fully_visible
[PASS] test_help_text_visible_and_updated
[PASS] test_diagram_not_clipped

--- 執行 Phase 10-01 國際化與英文介面測試 ---
[PASS] test_missing_timestamp_text
[PASS] test_no_chinese_in_english_mode
[PASS] test_switch_back_to_chinese
[PASS] test_diagrams_rerender_on_language_change

--- 執行 Phase 11 臨床工具與衛教模式測試 ---
[PASS] test_edit_delete_and_preset_record
[PASS] test_reverse_highlight_on_diagram
[PASS] test_multi_encounter_and_soap_summary
[PASS] test_education_mode_and_drawing_layer
[PASS] test_embed_mode_and_png_export
[PASS] test_custom_and_host_presets

--- 執行 Phase 12 臉部獨立系統測試 ---
[PASS] test_face_subtabs_visibility_and_switch
[PASS] test_aesthetic_bilateral_mirror_and_unlock
[PASS] test_aesthetic_multi_select_batch_and_totalizer
[PASS] test_surgical_ten_zones_single_click_and_rl_safety

--- 執行原型方法快照比對 ---
[PASS] 原型方法快照比對完全一致（共 92 個方法）

停止本機測試伺服器...

==================================================
 測試結果: 通過 87, 失敗 0, 跳過 0
==================================================
```

## 提交記錄（未推送至遠端）
- `test(face): add phase 12 TDD end-to-end tests for dual face sub-tabs`
- `feat(face): implement aesthetic sub-tab with multi-select bilateral batch and single-write storage`
- `feat(face): implement surgical ten-zone SVG, procedure form, APIconnect spec, and full regression pass`
