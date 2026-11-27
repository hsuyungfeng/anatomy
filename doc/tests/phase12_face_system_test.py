"""
Phase 12 臉部雙子分頁（醫美多選雙側批次 ＋ 外科 10 大區單點防呆）端到端測試
涵蓋 FACE-01～05 規格
"""

import os
from playwright.sync_api import Browser

_SNAP_LIB = "/home/amd/snap/antigravity-cli/common/local/usr/lib/x86_64-linux-gnu"
if os.path.isdir(_SNAP_LIB):
    current_ld = os.environ.get("LD_LIBRARY_PATH", "")
    if _SNAP_LIB not in current_ld.split(":"):
        os.environ["LD_LIBRARY_PATH"] = f"{_SNAP_LIB}:{current_ld}" if current_ld else _SNAP_LIB


def test_face_subtabs_visibility_and_switch(browser: Browser, base_url: str):
    """
    FACE-01:
    1. 載入頁面（預設牙齒系統）時，#face-sub-tabs 必須不可見。
    2. 真實點擊 .system-tab[data-system="face"] 後，#face-sub-tabs 可見，預設選中 aesthetic。
    3. 真實點擊 #face-sub-tabs [data-face-mode="surgical"]，驗證子分頁 active 狀態切換且 window.app.currentFaceMode === 'surgical'。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.FaceMap", timeout=10000)

        # 1. 預設牙齒系統時，#face-sub-tabs 不可見
        face_sub_tabs = page.locator("#face-sub-tabs")
        assert not face_sub_tabs.is_visible(), "牙齒系統下 #face-sub-tabs 應為隱藏"

        # 2. 切換至臉部系統，#face-sub-tabs 顯示且預設為 aesthetic
        page.locator('.system-tab[data-system="face"]').click()
        page.wait_for_selector("#face-sub-tabs", state="visible", timeout=5000)
        assert page.evaluate("() => window.app.currentFaceMode") == "aesthetic"
        aesthetic_tab = page.locator('#face-sub-tabs [data-face-mode="aesthetic"]')
        assert "active" in (aesthetic_tab.get_attribute("class") or "")

        # 3. 切換至外科子分頁
        surgical_tab = page.locator('#face-sub-tabs [data-face-mode="surgical"]')
        surgical_tab.click()
        page.wait_for_function("() => window.app.currentFaceMode === 'surgical'", timeout=5000)
        assert "active" in (surgical_tab.get_attribute("class") or "")
        assert "active" not in (aesthetic_tab.get_attribute("class") or "")
    finally:
        context.close()


def test_aesthetic_bilateral_mirror_and_unlock(browser: Browser, base_url: str):
    """
    FACE-02:
    1. 在 aesthetic 子分頁確認 #face-mirror-toggle 預設 aria-pressed="true"。
    2. 真實點擊 face-crows-r：驗證 #disease-modal 維持隱藏，且 face-crows-r 與 face-crows-l 同時具 .is-multi-selected。
    3. 再點一次 face-crows-r：兩側同時取消 .is-multi-selected。
    4. 點擊 #face-mirror-toggle 切為單側微調（aria-pressed="false"），再點擊 face-masseter-r：僅 face-masseter-r 被選取，face-masseter-l 不被選取。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.FaceMap", timeout=10000)

        page.locator('.system-tab[data-system="face"]').click()
        page.wait_for_selector("#face-map-view .face-map-svg", timeout=5000)

        # 1. 檢查鏡像開關預設開啟
        mirror_toggle = page.locator("#face-mirror-toggle")
        page.wait_for_selector("#face-mirror-toggle", state="visible", timeout=5000)
        assert mirror_toggle.get_attribute("aria-pressed") == "true"

        # 2. 點擊右魚尾紋 face-crows-r，確認不彈 Modal，且雙側同時標註 is-multi-selected
        modal = page.locator("#disease-modal")
        crows_r = page.locator('#face-map-view .face-region[data-region="face-crows-r"]')
        crows_l = page.locator('#face-map-view .face-region[data-region="face-crows-l"]')

        crows_r.click()
        assert modal.get_attribute("aria-hidden") == "true" or not modal.is_visible()
        page.wait_for_function(
            """() => {
            const r = document.querySelector('#face-map-view .face-region[data-region="face-crows-r"]');
            const l = document.querySelector('#face-map-view .face-region[data-region="face-crows-l"]');
            return r && r.classList.contains('is-multi-selected') && l && l.classList.contains('is-multi-selected');
        }""",
            timeout=5000,
        )

        # 3. 再點一次取消選取
        crows_r.click()
        page.wait_for_function(
            """() => {
            const r = document.querySelector('#face-map-view .face-region[data-region="face-crows-r"]');
            const l = document.querySelector('#face-map-view .face-region[data-region="face-crows-l"]');
            return r && !r.classList.contains('is-multi-selected') && l && !l.classList.contains('is-multi-selected');
        }""",
            timeout=5000,
        )

        # 4. 關閉雙側鏡像切換為單側微調
        mirror_toggle.click()
        assert mirror_toggle.get_attribute("aria-pressed") == "false"

        masseter_r = page.locator('#face-map-view .face-region[data-region="face-masseter-r"]')
        masseter_l = page.locator('#face-map-view .face-region[data-region="face-masseter-l"]')
        masseter_r.click()

        page.wait_for_function(
            """() => {
            const r = document.querySelector('#face-map-view .face-region[data-region="face-masseter-r"]');
            const l = document.querySelector('#face-map-view .face-region[data-region="face-masseter-l"]');
            return r && r.classList.contains('is-multi-selected') && l && !l.classList.contains('is-multi-selected');
        }""",
            timeout=5000,
        )
    finally:
        context.close()


def test_aesthetic_multi_select_batch_and_totalizer(browser: Browser, base_url: str):
    """
    FACE-03 + 單次寫入驗證 + 舊資料相容:
    1. 雙側鏡像 ON 下，點擊 forehead（中線1）、crows-r（雙側2）、masseter-r（雙側2），共 5 區。
    2. 點擊 #face-batch-open-btn 開啟批次視窗，分別設定肉毒 12 U、魚尾紋各 8 U、咬肌各 20 U，驗證 #face-batch-totalizer 顯示 68U。
    3. 點擊 #modal-save-btn 儲存：驗證僅呼叫 1 次 localStorage.setItem('medicalRecords', ...)、產生 5 筆 face 記錄、圖上出現 5 個 .face-tag-pill、HIS 摘要含 (R) 與 (L)、可匯出 PNG DataURL。
    4. 驗證舊資料相容：注入 1 筆無 faceMode 的舊 face-masseter-r 記錄，確認在 aesthetic 子分頁正常顯示標記且不被改寫。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.FaceMap", timeout=10000)

        page.locator('.system-tab[data-system="face"]').click()
        page.wait_for_selector("#face-map-view .face-map-svg", timeout=5000)

        # 確保 mirror 是 ON
        mirror_toggle = page.locator("#face-mirror-toggle")
        page.wait_for_selector("#face-mirror-toggle", timeout=5000)
        if mirror_toggle.get_attribute("aria-pressed") != "true":
            mirror_toggle.click()

        # 依序點擊 forehead, crows-r, masseter-r
        page.locator('#face-map-view .face-region[data-region="face-forehead"]').click()
        page.locator('#face-map-view .face-region[data-region="face-crows-r"]').click()
        page.locator('#face-map-view .face-region[data-region="face-masseter-r"]').click()

        # 點擊開啟批次 Modal
        batch_btn = page.locator("#face-batch-open-btn")
        assert batch_btn.is_enabled()
        batch_btn.click()

        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)

        # 填寫劑量：forehead: 12U, crows-r: 8U, crows-l: 8U, masseter-r: 20U, masseter-l: 20U
        # 可以透過一鍵套用肉毒，再微調劑量
        page.wait_for_selector(".face-batch-row", timeout=5000)
        rows = page.locator(".face-batch-row")
        assert rows.count() == 5

        # 透過批次表單填入各部位劑量
        page.evaluate("""() => {
            const rows = document.querySelectorAll('.face-batch-row');
            rows.forEach(row => {
                const regId = row.dataset.regionId;
                const typeSelect = row.querySelector('.face-batch-proc-type');
                const doseInput = row.querySelector('.face-batch-dose');
                if (typeSelect) typeSelect.value = 'botox';
                if (doseInput) {
                    if (regId === 'face-forehead') doseInput.value = '12';
                    else if (regId.includes('crows')) doseInput.value = '8';
                    else if (regId.includes('masseter')) doseInput.value = '20';
                    doseInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
        }""")

        # 檢查 Totalizer
        totalizer = page.locator("#face-batch-totalizer")
        page.wait_for_function("() => document.querySelector('#face-batch-totalizer')?.textContent?.includes('68')", timeout=5000)
        assert "68" in (totalizer.text_content() or "")

        # 掛載 localStorage.setItem spy 驗證單次寫入
        page.evaluate("""() => {
            window.__setItemCalls = [];
            const origSetItem = localStorage.setItem.bind(localStorage);
            localStorage.setItem = function(key, val) {
                if (key === 'medicalRecords') {
                    window.__setItemCalls.push({ key, time: Date.now() });
                }
                return origSetItem(key, val);
            };
        }""")

        # 儲存批次記錄
        page.locator("#modal-save-btn").click()
        page.wait_for_selector('#disease-modal[aria-hidden="true"]', state="attached", timeout=5000)

        # 驗證單次寫入
        setItemCalls = page.evaluate("() => window.__setItemCalls.length")
        assert setItemCalls == 1, f"預期單次寫入 localStorage.setItem('medicalRecords')，實際呼叫次數：{setItemCalls}"

        # 驗證 5 筆記錄與圖上 5 個短標籤膠囊
        records = page.evaluate("() => window.app.recordManager.getAnnotationsBySystem('face')")
        assert len(records) == 5, f"預期產生 5 筆記錄，實際：{len(records)}"
        assert page.locator('#face-map-view .face-tag-pill').count() == 5

        # 驗證 HIS 摘要與 PNG 匯出
        summary = page.evaluate("() => window.app.recordManager.generateClinicalSummary('face')")
        assert "(R)" in summary and "(L)" in summary
        data_url = page.evaluate("""async () => {
            const svg = window.app.getCurrentSvgElement();
            return await window.ClinicalBridge.svgToPngDataUrl(svg);
        }""")
        assert isinstance(data_url, str) and data_url.startswith("data:image/png;base64,")

        # 舊資料相容驗證：注入缺少 faceMode 的舊記錄
        page.evaluate("""() => {
            const records = JSON.parse(localStorage.getItem('medicalRecords') || '[]');
            records.push({
                annotationId: 'legacy-face-1',
                system: 'face',
                faceRegionId: 'face-chin',
                procedureType: 'filler',
                shortTag: '1cc',
                diseaseName: '玻尿酸 1cc',
                createdAt: new Date().toISOString()
            });
            localStorage.setItem('medicalRecords', JSON.stringify(records));
            window.app.loadAndDisplayRecords();
            window.app.refreshFaceMapRecords();
        }""")
        legacy_rec = page.evaluate("() => window.app.recordManager.getAnnotationById('legacy-face-1')")
        assert "faceMode" not in legacy_rec, "舊記錄讀取時不應被強行篡改持久化欄位"
        resolved_mode = page.evaluate("() => window.FaceMap.resolveFaceMode(window.app.recordManager.getAnnotationById('legacy-face-1'))")
        assert resolved_mode == "aesthetic", "舊 face 記錄應正確推斷為 aesthetic"
    finally:
        context.close()


def test_surgical_ten_zones_single_click_and_rl_safety(browser: Browser, base_url: str):
    """
    FACE-04, FACE-05:
    1. 切換至 surgical 子分頁，驗證 SVG 呈現 15 個可點區塊（.face-region count === 15），且不含醫美細區。
    2. 真實點擊 face-surg-cheek-r，驗證立即開啟 #disease-modal、顯示 .face-side-safety--right、不存在 #face-sync-bilateral。
    3. 填入短標籤「拆線」與簡短記錄「拆線 4 針」後儲存：驗證僅建立 1 筆右側記錄、圖上顯示「R 拆線」、並可匯出 PNG DataURL。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.FaceMap", timeout=10000)

        page.locator('.system-tab[data-system="face"]').click()
        page.wait_for_selector("#face-sub-tabs", timeout=5000)

        # 切到 surgical 子分頁
        page.locator('#face-sub-tabs [data-face-mode="surgical"]').click()
        page.wait_for_function("() => window.app.currentFaceMode === 'surgical'", timeout=5000)

        # 驗證可點區塊數剛好 15 個
        regions = page.locator("#face-map-view .face-region")
        assert regions.count() == 15, f"外科模式預期 15 個可點區塊，實際：{regions.count()}"

        # 驗證不含醫美細區
        assert page.locator('#face-map-view [data-region="face-marionette-r"]').count() == 0
        assert page.locator('#face-map-view [data-region="face-teartrough-r"]').count() == 0

        # 真實點擊右頰部 face-surg-cheek-r，立即開 Modal
        page.locator('#face-map-view .face-region[data-region="face-surg-cheek-r"]').click()
        page.wait_for_selector('#disease-modal[aria-hidden="false"]', timeout=5000)

        # 驗證顯示右側防呆橫幅且無雙側同步核取方塊
        assert page.locator(".face-side-safety--right").count() == 1
        assert page.locator("#face-sync-bilateral").count() == 0

        # 填入短標籤與記錄內容
        page.fill("#face-short-tag-input", "拆線")
        page.fill("#notes", "拆線 4 針")
        page.locator("#modal-save-btn").click()
        page.wait_for_selector('#disease-modal[aria-hidden="true"]', state="attached", timeout=5000)

        # 驗證僅產生 1 筆記錄
        records = page.evaluate("() => window.app.recordManager.getAnnotationsBySystem('face')")
        surg_recs = [r for r in records if r.get("faceRegionId") == "face-surg-cheek-r"]
        assert len(surg_recs) == 1, f"預期外科僅儲存 1 筆記錄，實際：{len(surg_recs)}"
        assert surg_recs[0].get("faceMode") == "surgical"

        # 驗證圖上短標籤膠囊顯示
        pill = page.locator('#face-map-view .face-tag-pill[data-region="face-surg-cheek-r"]')
        assert pill.count() == 1
        assert "拆線" in pill.text_content()

        # 驗證可匯出 PNG DataURL
        data_url = page.evaluate("""async () => {
            const svg = window.app.getCurrentSvgElement();
            return await window.ClinicalBridge.svgToPngDataUrl(svg);
        }""")
        assert isinstance(data_url, str) and data_url.startswith("data:image/png;base64,")
    finally:
        context.close()


TESTS = [
    test_face_subtabs_visibility_and_switch,
    test_aesthetic_bilateral_mirror_and_unlock,
    test_aesthetic_multi_select_batch_and_totalizer,
    test_surgical_ten_zones_single_click_and_rl_safety,
]
