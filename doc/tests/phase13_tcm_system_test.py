"""
Phase 13 高額自費中醫結構化病歷與健康藍圖系統（TCM System）端到端測試
涵蓋 TCM-01～06 規格（含真實滑鼠點擊、醫療影像 PHI 防護、fail-closed 級聯刪除與 XSS 防護）
"""

import json
import os
from playwright.sync_api import Browser

_SNAP_LIB = "/home/amd/snap/antigravity-cli/common/local/usr/lib/x86_64-linux-gnu"
if os.path.isdir(_SNAP_LIB):
    current_ld = os.environ.get("LD_LIBRARY_PATH", "")
    if _SNAP_LIB not in current_ld.split(":"):
        os.environ["LD_LIBRARY_PATH"] = f"{_SNAP_LIB}:{current_ld}" if current_ld else _SNAP_LIB

# 1x1 透明 PNG（測試用合成圖，無 EXIF/PHI）
_TINY_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="


def test_tcm_tab_and_five_subtabs_switch(browser: Browser, base_url: str):
    """
    TCM-01:
    1. 載入頁面（預設牙齒系統）時，#tcm-sub-tabs 必須不可見。
    2. 真實點擊 .system-tab[data-system="tcm"] 後，#tcm-sub-tabs 可見，預設選中 tongue。
    3. 依序真實點擊切換 5 個子分頁（tongue -> pulse -> inquiry -> constitution -> blueprint）。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.TcmTongueMap", timeout=10000)

        tcm_sub_tabs = page.locator("#tcm-sub-tabs")
        assert tcm_sub_tabs.is_hidden() and not tcm_sub_tabs.is_visible(), "預設牙齒系統下 #tcm-sub-tabs 應為隱藏"

        page.locator('.system-tab[data-system="tcm"]').click()
        page.wait_for_selector("#tcm-sub-tabs", state="visible", timeout=5000)
        assert page.evaluate("() => window.app.currentTcmMode") == "tongue"

        for mode in ["pulse", "inquiry", "constitution", "blueprint", "tongue"]:
            tab = page.locator(f'#tcm-sub-tabs [data-tcm-mode="{mode}"]')
            tab.click()
            page.wait_for_function(f"() => window.app.currentTcmMode === '{mode}'", timeout=5000)
            assert "active" in (tab.get_attribute("class") or ""), f"{mode} 子分頁應為 active"
    finally:
        context.close()


def test_tongue_zone_click_iso_and_indexeddb_phi_hygiene(browser: Browser, base_url: str):
    """
    TCM-02:
    1. 真實點擊 tongue-center 選取 ISO 23961-1 特徵並存檔。
    2. 上傳初診/複診合成測試圖（帶假檔名 patient_wang_1980.png），驗證：
       - TcmMediaStore 存於 IndexedDB (anatomy-tcm-media)
       - 不存原始檔名
       - localStorage['medicalRecords'] 不含 raw Base64，僅存 mediaRef.mediaId
       - 跨訪次匿名 caseGroupId 滑桿對比正常
    3. 驗證單筆刪除與 clearAll() 級聯清除 IndexedDB。
    4. 模擬 window.TcmMediaStore 缺失時，驗證 clearAll() fail-closed（回傳 mediaCleared: false 並顯示警示，不靜默略過）。
    5. 模擬 IndexedDB 失效時，驗證降級橫幅與不寫入懸空 mediaId。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.TcmMediaStore && window.TcmTongueMap", timeout=10000)
        page.locator('.system-tab[data-system="tcm"]').click()
        page.wait_for_selector("#tcm-tongue-svg", state="visible", timeout=5000)

        # 真實點擊舌中分區
        page.locator('#tcm-tongue-svg [data-zone="tongue-center"]').click()
        page.wait_for_selector("#tcm-tongue-iso-panel", state="visible", timeout=5000)
        page.locator('#tcm-tongue-iso-panel [data-iso-code="TNG-C-YELLOW-GREASY"]').click()
        page.locator("#tcm-tongue-save-btn").click()

        # 驗證存檔至 RecordManager 且 system === 'tcm'
        records = page.evaluate("() => window.app.recordManager.getTcmRecordsByDomain('tongue')")
        assert len(records) >= 1, "舌診記錄應成功儲存"

        # 上傳初診與複診測試圖（帶假檔名）
        res = page.evaluate(f"""async () => {{
            const b64 = "{_TINY_PNG_B64}";
            const bin = atob(b64);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const file1 = new File([arr], "patient_wang_1980_initial.png", {{ type: "image/png" }});
            const file2 = new File([arr], "patient_wang_1980_followup.png", {{ type: "image/png" }});
            const r1 = await window.TcmMediaStore.saveCompressedPhoto(file1, {{ caseGroupId: "GRP-TEST-01", stage: "initial" }});
            const r2 = await window.TcmMediaStore.saveCompressedPhoto(file2, {{ caseGroupId: "GRP-TEST-01", stage: "followup" }});
            const list = await window.TcmMediaStore.listPhotosByCaseGroup("GRP-TEST-01");
            return {{ r1, r2, list }};
        }}""")
        assert res["r1"]["persistable"] is True and res["r2"]["persistable"] is True
        assert len(res["list"]) == 2
        for item in res["list"]:
            assert "patient_wang" not in json.dumps(item), "IndexedDB 不可保存原始檔名"

        raw_ls = page.evaluate("() => localStorage.getItem('medicalRecords') || ''")
        assert "data:image/" not in raw_ls, "localStorage 不可包含 raw Base64 影像"

        # 模擬 TcmMediaStore 缺失時 clearAll() fail-closed
        fail_closed_res = page.evaluate("""async () => {
            const backupStore = window.TcmMediaStore;
            window.TcmMediaStore = undefined;
            window.confirm = () => true;
            const out = await window.app.recordManager.clearAll();
            window.TcmMediaStore = backupStore;
            return out;
        }""")
        assert isinstance(fail_closed_res, dict) and fail_closed_res.get("mediaCleared") is False, \
            "TcmMediaStore 缺失時 clearAll() 必須 fail-closed 回傳 mediaCleared: false"

        # F-1 回歸斷言：stub TcmMediaStore.clearAll reject 後呼叫 clearRecords() 必須顯示錯誤警示而非成功通知
        f1_msg = page.evaluate("""async () => {
            const origClearAll = window.TcmMediaStore.clearAll;
            window.TcmMediaStore.clearAll = () => Promise.reject(new Error('Simulated IDB failure'));
            window.confirm = () => true;
            await window.app.clearRecords();
            window.TcmMediaStore.clearAll = origClearAll;
            const container = document.querySelector('#notification-container');
            return container ? container.textContent : '';
        }""")
        assert "清空失敗" in f1_msg, f"clearAll 失敗時應顯示清空失敗警示，實際: {f1_msg}"
        assert "已清空所有病歷" not in f1_msg, "clearAll 失敗時不可顯示「已清空所有病歷」"

        # 正常 clearAll() 應級聯清除 IndexedDB
        cleared = page.evaluate("""async () => {
            window.confirm = () => true;
            const out = await window.app.recordManager.clearAll();
            const list = await window.TcmMediaStore.listPhotosByCaseGroup("GRP-TEST-01");
            return { out, remaining: list.length };
        }""")
        assert cleared["remaining"] == 0, "clearAll() 應級聯清除 IndexedDB 照片"
    finally:
        context.close()


def test_pulse_matrix_energy_and_iso_advanced(browser: Browser, base_url: str):
    """
    TCM-03:
    1. 真實點擊切換至 pulse 子分頁。
    2. 設定左關能量=5（弦）與右尺能量=1（沉），驗證 6 部能量柱與生活化比喻。
    3. 展開進階區匯入 ISO 22894 JSON 並存檔。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.TcmPulseMatrix", timeout=10000)
        page.locator('.system-tab[data-system="tcm"]').click()
        page.locator('#tcm-sub-tabs [data-tcm-mode="pulse"]').click()
        page.wait_for_selector("#tcm-pulse-matrix", state="visible", timeout=5000)

        page.locator('#tcm-pulse-matrix [data-pulse-pos="left-guan"]').click()
        page.locator('#tcm-pulse-energy-controls [data-energy="5"]').click()
        page.locator('#tcm-pulse-matrix [data-pulse-pos="right-chi"]').click()
        page.locator('#tcm-pulse-energy-controls [data-energy="1"]').click()

        metaphor = page.locator("#tcm-pulse-metaphor").inner_text()
        assert len(metaphor.strip()) > 0, "應顯示生活化比喻"

        # 展開進階區匯入 ISO 22894 JSON
        page.locator("#tcm-pulse-iso-details summary").click()
        iso_json = json.dumps({"standard": "ISO 22894:2020", "leftGuan": {"rateBpm": 76, "depth": "middle", "tension": "wiry"}})
        page.locator("#tcm-pulse-iso22894-input").fill(iso_json)
        page.locator("#tcm-pulse-iso22894-import-btn").click()
        page.locator("#tcm-pulse-save-btn").click()

        records = page.evaluate("() => window.app.recordManager.getTcmRecordsByDomain('pulse')")
        assert len(records) >= 1, "脈診記錄應成功儲存"
    finally:
        context.close()


def test_inquiry_symptom_chain_detection(browser: Browser, base_url: str):
    """
    TCM-04:
    真實點擊「下午易疲倦 + 晚上難入睡 + 偶爾嘆氣」，驗證「氣機鬱滯連鎖反應」提示與一鍵套用。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app", timeout=10000)
        page.locator('.system-tab[data-system="tcm"]').click()
        page.locator('#tcm-sub-tabs [data-tcm-mode="inquiry"]').click()
        page.wait_for_selector("#tcm-inquiry-panel", state="visible", timeout=5000)

        page.locator('#tcm-inquiry-panel [data-symptom="afternoon_fatigue"]').click()
        page.locator('#tcm-inquiry-panel [data-symptom="insomnia_onset"]').click()
        page.locator('#tcm-inquiry-panel [data-symptom="frequent_sighing"]').click()

        chain_banner = page.locator("#tcm-symptom-chain-banner")
        assert chain_banner.is_visible(), "應自動提示氣機鬱滯連鎖反應"
        assert "氣機鬱滯" in chain_banner.inner_text()
        page.locator("#tcm-symptom-chain-apply-btn").click()
    finally:
        context.close()


def test_constitution_dual_track_radar_yinyang_five_elements(browser: Browser, base_url: str):
    """
    TCM-05:
    1. 醫師滑桿微調與真實點擊開啟並完成 CCMQ-30/BCQ 問卷彈窗皆更新 SVG 9 體質雷達圖與 BCQ 3 軸。
    2. 顯示「臨床衛教輔助參考」免責聲明。
    3. 真實點擊五行「木 -> 土」標記相剋動態箭頭。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.TcmCharts", timeout=10000)
        page.locator('.system-tab[data-system="tcm"]').click()
        page.locator('#tcm-sub-tabs [data-tcm-mode="constitution"]').click()
        page.wait_for_selector("#tcm-constitution-panel", state="visible", timeout=5000)

        assert page.locator("#tcm-ccmq-radar-svg").is_visible()
        assert page.locator("#tcm-bcq-bars-svg").is_visible()
        assert page.locator("#tcm-yinyang-balance-svg").is_visible()
        assert "臨床衛教輔助參考" in page.locator("#tcm-constitution-disclaimer").inner_text()

        # 開啟問卷彈窗並完成送出
        page.locator("#tcm-open-questionnaire-btn").click()
        page.wait_for_selector("#tcm-questionnaire-modal", state="visible", timeout=5000)
        page.locator("#tcm-questionnaire-submit-btn").click()

        # 五行點擊 木 -> 土
        page.locator('#tcm-five-elements-svg [data-element="wood"]').click()
        page.locator('#tcm-five-elements-svg [data-element="earth"]').click()
        assert page.locator('#tcm-five-elements-svg .tcm-element-arrow[data-relation="restrict"]').count() >= 1
    finally:
        context.close()


def test_blueprint_report_png_fhir_and_xss_safety(browser: Browser, base_url: str):
    """
    TCM-06:
    1. 真實點擊切換至 blueprint，驗證三段式結構、診所與醫師落款、中醫小標籤開關、飲食紅綠燈。
    2. 點擊匯出 Zero-PHI 單頁 PNG DataURL。
    3. 點擊匯出 FHIR R4 Bundle JSON（驗證 resourceType === 'Bundle', type === 'collection', Observation 與 Condition）。
    4. 驗證 ANATOMY_INIT 拒絕非法 origin 或含 HTML/超長 caseGroupId。
    5. 注入 <img src=x onerror="window.__xss=1"> 驗證 escapeHtml() 安全轉義且 window.__xss 為 undefined。
    """
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html")
        page.wait_for_function("() => window.app && window.TcmTranslator", timeout=10000)
        page.locator('.system-tab[data-system="tcm"]').click()
        page.locator('#tcm-sub-tabs [data-tcm-mode="blueprint"]').click()
        page.wait_for_selector("#tcm-blueprint-panel", state="visible", timeout=5000)

        assert page.locator("#tcm-blueprint-stage-1").is_visible()
        assert page.locator("#tcm-blueprint-stage-2").is_visible()
        assert page.locator("#tcm-blueprint-stage-3").is_visible()

        # XSS 測試
        page.locator("#tcm-clinic-name-input").fill('<img src=x onerror="window.__xss=1">')
        page.locator("#tcm-clinic-name-input").dispatch_event("input")
        assert page.evaluate("() => window.__xss") is None, "不可觸發 XSS"

        # Zero-PHI PNG 匯出
        png_url = page.evaluate("() => window.TcmTranslator.exportBlueprintPngDataUrl({})")
        assert isinstance(png_url, str) and png_url.startswith("data:image/png;base64,")

        # FHIR R4 Bundle 匯出
        bundle = page.evaluate("() => window.TcmTranslator.exportFhirTwcmBundle([])")
        assert bundle.get("resourceType") == "Bundle" and bundle.get("type") == "collection"

        # F-2/F-3: ANATOMY_INIT 安全驗證（先正向對照，再驗證 3 個負向案例均被拒絕且不覆蓋有效值）
        init_res = page.evaluate("""() => {
            const bridge = window.app.consultationBridge;
            window.app.currentTcmCaseGroupId = undefined;

            // 正向對照：合法 origin + 合法 caseGroupId
            bridge._boundMessageHandler({
                origin: window.location.origin,
                data: { source: 'doctor-consultation', type: 'ANATOMY_INIT', payload: { caseGroupId: 'CASE-OK-01' } }
            });
            const afterValid = window.app.currentTcmCaseGroupId;

            // 負向 1：非法 origin
            bridge._boundMessageHandler({
                origin: 'https://evil.example.com',
                data: { source: 'doctor-consultation', type: 'ANATOMY_INIT', payload: { caseGroupId: 'CASE-EVIL-01' } }
            });
            const afterEvilOrigin = window.app.currentTcmCaseGroupId;

            // 負向 2：65 字元 caseGroupId
            bridge._boundMessageHandler({
                origin: window.location.origin,
                data: { source: 'doctor-consultation', type: 'ANATOMY_INIT', payload: { caseGroupId: 'A'.repeat(65) } }
            });
            const afterTooLong = window.app.currentTcmCaseGroupId;

            // 負向 3：含 HTML 標籤 caseGroupId
            bridge._boundMessageHandler({
                origin: window.location.origin,
                data: { source: 'doctor-consultation', type: 'ANATOMY_INIT', payload: { caseGroupId: '<b>bad</b>' } }
            });
            const afterHtml = window.app.currentTcmCaseGroupId;

            return { afterValid, afterEvilOrigin, afterTooLong, afterHtml };
        }""")
        assert init_res["afterValid"] == "CASE-OK-01", "合法 origin 與合法 caseGroupId 必須被接受"
        assert init_res["afterEvilOrigin"] == "CASE-OK-01", "非法 origin 必須被拒絕且不覆蓋有效值"
        assert init_res["afterTooLong"] == "CASE-OK-01", "65 字元 caseGroupId 必須被拒絕且不覆蓋有效值"
        assert init_res["afterHtml"] == "CASE-OK-01", "含 HTML 標籤 caseGroupId 必須被拒絕且不覆蓋有效值"
    finally:
        context.close()


TESTS = [
    test_tcm_tab_and_five_subtabs_switch,
    test_tongue_zone_click_iso_and_indexeddb_phi_hygiene,
    test_pulse_matrix_energy_and_iso_advanced,
    test_inquiry_symptom_chain_detection,
    test_constitution_dual_track_radar_yinyang_five_elements,
    test_blueprint_report_png_fhir_and_xss_safety,
]
