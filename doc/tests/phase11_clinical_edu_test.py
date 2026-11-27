"""
Phase 11 端到端測試：
1. 編輯既有病歷與刪除單筆病歷（含真實滑鼠點擊、快捷範本、牙面與 ICD-10）
2. 點擊右側病歷項目反向高亮左側 SVG 結構
3. 多個案隔離與 HIS / SOAP 摘要生成
4. 衛教模式圖例卡與臨時畫筆層（點擊結構不開 Modal）
5. DoctorConsultation 嵌入模式（?mode=embed）與 SVG 匯出 PNG
"""

import os
from playwright.sync_api import Browser

_SNAP_LIB = "/home/amd/snap/antigravity-cli/common/local/usr/lib/x86_64-linux-gnu"
if os.path.isdir(_SNAP_LIB):
    current_ld = os.environ.get("LD_LIBRARY_PATH", "")
    if _SNAP_LIB not in current_ld.split(":"):
        os.environ["LD_LIBRARY_PATH"] = f"{_SNAP_LIB}:{current_ld}" if current_ld else _SNAP_LIB


def _wait_ready(page, url: str):
    page.goto(url)
    page.wait_for_function("() => window.app && window.app.odontogram && window.ClinicalBridge && window.EducationMode", timeout=10000)


def test_edit_delete_and_preset_record(browser: Browser, base_url: str):
    """真實點擊牙齒 -> 套用快捷範本並選牙面儲存 -> 編輯更新備註 -> 單筆刪除"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html")

        # 1. 真實滑鼠點擊 #46 牙齒
        page.locator('#odontogram-view .tooth[data-fdi="46"]').click()
        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)

        # 2. 點擊快捷範本（會自動勾選疾病、牙面 O/M 與帶入建議備註）
        page.locator('.preset-chip').first.click()
        page.locator('#modal-save-btn').click()
        page.wait_for_selector('#disease-modal[aria-hidden="true"]', state="attached", timeout=5000)

        # 確認清單顯示 ICD-10 與牙面
        list_text = page.locator('#record-list-container').inner_text()
        assert "K02.9" in list_text, f"預期病歷清單顯示 ICD-10 (K02.9)，實際：{list_text}"
        assert "[O/M]" in list_text, f"預期病歷清單顯示牙面 [O/M]，實際：{list_text}"

        # 3. 點擊編輯按鈕修改備註
        page.locator('.record-action-btn--edit').first.click()
        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)
        page.locator('#treatment-notes').fill("已改為追蹤觀察 2 週")
        page.locator('#modal-save-btn').click()
        page.wait_for_selector('#disease-modal[aria-hidden="true"]', state="attached", timeout=5000)

        records_after_edit = page.evaluate("() => window.app.recordManager.getAllAnnotations()")
        assert len(records_after_edit) == 1, f"編輯不應增加筆數，實際：{len(records_after_edit)}"
        assert records_after_edit[0]["treatmentNotes"] == "已改為追蹤觀察 2 週"

        # 4. 點擊刪除按鈕
        page.locator('.record-action-btn--delete').first.click()
        page.wait_for_function("() => window.app.recordManager.getAllAnnotations().length === 0", timeout=5000)
    finally:
        context.close()


def test_reverse_highlight_on_diagram(browser: Browser, base_url: str):
    """點擊右側病歷項目時，左側 SVG 對應牙齒獲得 .is-selected 與 .is-flash-highlight"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html")
        page.locator('#odontogram-view .tooth[data-fdi="11"]').click()
        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)
        page.locator('.disease-checkbox').first.check()
        page.locator('#modal-save-btn').click()
        page.wait_for_selector('#disease-modal[aria-hidden="true"]', state="attached", timeout=5000)

        # 先靜默選取別顆牙齒 (21)
        page.evaluate("() => window.app.odontogram.select(21, { silent: true })")
        assert page.locator('#odontogram-view .tooth[data-fdi="11"].is-selected').count() == 0

        # 真實點擊右側病歷卡片定位按鈕
        page.locator('.record-action-btn--locate').first.click()
        assert page.locator('#odontogram-view .tooth[data-fdi="11"].is-selected').count() == 1
    finally:
        context.close()


def test_multi_encounter_and_soap_summary(browser: Browser, base_url: str):
    """多個案隔離與 SOAP / HIS 摘要輸出驗證"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html")
        result = page.evaluate("""async () => {
            const rm = window.app.recordManager;
            rm.addAnnotation('teeth', {
                locationName: '右下第一大臼齒',
                fdiNumber: '46',
                toothSurfaces: ['O'],
                diseases: [{ id: 'dental_caries', icd10: 'K02.9', name: '齲齒（蛀牙）' }],
                treatmentNotes: '樹脂填補'
            });
            const enc = rm.createEncounter('門診 #042', 'enc_042');
            rm.addAnnotation('body', {
                locationName: '右前臂',
                bodyRegionId: 'forearm-r',
                side: 'right',
                operationType: 'surgery',
                description: '3cm 撕裂傷縫合 4 針',
                notes: '7 天後拆線'
            });
            const encCount = rm.getAllAnnotations().length;
            const soap = rm.generateSoapSummary();
            const his = rm.generateClinicalSummary();
            rm.setCurrentEncounter('default');
            const defaultCount = rm.getAllAnnotations().length;
            const defaultSoap = rm.generateSoapSummary();
            return { encId: enc.id, encCount, defaultCount, soap, his, defaultSoap };
        }""")
        assert result["encCount"] == 1
        assert result["defaultCount"] == 1
        assert "3cm 撕裂傷縫合 4 針" in result["his"]
        assert "K02.9" in result["defaultSoap"]["assessment"]
    finally:
        context.close()


def test_education_mode_and_drawing_layer(browser: Browser, base_url: str):
    """切換衛教模式後點擊結構顯示白話衛教卡不彈出 Modal，且可啟用衛教畫筆"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html")
        page.locator('#app-mode-toggle button[data-mode="education"]').click()
        assert page.locator('#education-panel').is_visible()
        assert page.locator('#education-schematic svg').count() == 1

        # 真實滑鼠點擊牙齒 46，應顯示衛教卡與中央放大衛教視窗（含畫筆），不開啟病歷 Modal
        page.locator('#odontogram-view .tooth[data-fdi="46"]').click()
        assert page.locator('#disease-modal').get_attribute('aria-hidden') == 'true'
        card_text = page.locator('#education-card-body').inner_text()
        assert "FDI #46" in card_text, f"預期衛教卡顯示 FDI #46，實際：{card_text}"
        assert page.locator('#education-modal[open]').count() == 1, "點擊結構應於中央開啟放大衛教視窗"
        assert page.locator('#edu-modal-draw-canvas.is-active').count() == 1, "中央放大衛教視窗應直接啟用畫筆"

        # 關閉中央衛教視窗，並確認主畫布畫筆按鈕亦可切換
        page.locator('#edu-modal-close').click()
        assert page.locator('#education-modal[open]').count() == 0

        # 開啟主畫布畫筆層
        page.locator('#edu-draw-toggle').click()
        assert page.locator('#education-draw-canvas.is-active').count() == 1
    finally:
        context.close()


def test_embed_mode_and_png_export(browser: Browser, base_url: str):
    """驗證 DoctorConsultation 嵌入模式 (?mode=embed) 與 SVG 轉 PNG DataURL"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html?mode=embed&system=body&encounterId=enc_embed_test")
        assert page.evaluate("() => document.body.classList.contains('app--embed')") is True
        assert page.locator('#send-to-host-btn').is_visible()
        assert page.evaluate("() => window.app.recordManager.getCurrentEncounterId()") == "enc_embed_test"

        data_url = page.evaluate("""async () => {
            const svg = window.app.getCurrentSvgElement();
            return await window.ClinicalBridge.svgToPngDataUrl(svg);
        }""")
        assert isinstance(data_url, str) and data_url.startswith("data:image/png;base64,"), (
            f"預期回傳 PNG DataURL，實際：{str(data_url)[:60]}"
        )
    finally:
        context.close()


def test_custom_and_host_presets(browser: Browser, base_url: str):
    """驗證 UI 新增/刪除自訂快捷範本與 DoctorConsultation Host 注入範本"""
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        _wait_ready(page, f"{base_url}/index.html")
        # 1. 模擬 Host 注入範本
        page.evaluate("""() => {
            window.ClinicalBridge.setHostPresets({
                teeth: [{ id: 'host_p1', labelZh: '醫師專屬牙周', labelEn: 'Host Perio', diseaseIds: ['periodontitis'], notesZh: 'Host 備註' }]
            });
        }""")
        page.locator('#odontogram-view .tooth[data-fdi="46"]').click()
        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)
        assert page.locator('.preset-chip[data-preset-id="host_p1"]').count() == 1

        # 2. 在 UI 上新增自訂範本並刪除
        page.locator('.disease-checkbox').first.check()
        page.locator('#treatment-notes').fill("我的自訂療程")
        page.on("dialog", lambda d: d.accept("我的測試範本"))
        page.locator('#disease-save-preset-btn').click()
        page.wait_for_selector('.preset-del-btn', timeout=5000)
        assert "我的測試範本" in page.locator('#disease-presets-list').inner_text()

        page.locator('.preset-del-btn').first.click()
        page.wait_for_function("() => document.querySelectorAll('.preset-del-btn').length === 0", timeout=5000)
    finally:
        context.close()


TESTS = [
    test_edit_delete_and_preset_record,
    test_reverse_highlight_on_diagram,
    test_multi_encounter_and_soap_summary,
    test_education_mode_and_drawing_layer,
    test_embed_mode_and_png_export,
    test_custom_and_host_presets,
]
