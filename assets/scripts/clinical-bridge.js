/* ================================================
   臨床橋接與進階工具模組 (Clinical Bridge & Tools)
   負責：
   1. 臨床快捷範本 (Presets)
   2. 解剖圖帶標註匯出為 PNG（含衛教畫筆層疊加）
   3. DoctorConsultation URL Query 與 window.postMessage 雙向對接
   ================================================ */

(function (global) {
  'use strict';

  const ALLOWED_ORIGIN_PATTERNS = [
    /^https:\/\/(www\.)?doctor-toolbox\.com$/i,
    /^http:\/\/localhost(:\d+)?$/i,
    /^http:\/\/127\.0\.0\.1(:\d+)?$/i
  ];

  const CLINICAL_PRESETS = {
    teeth: [
      {
        id: 'preset_deep_caries_pulpitis',
        labelZh: '深齲＋牙髓炎',
        labelEn: 'Deep Caries + Pulpitis',
        diseaseIds: ['dental_caries', 'pulpitis'],
        surfaces: ['O', 'M'],
        notesZh: '深度齲齒波及牙髓，建議根管治療評估並追蹤叩診反應。',
        notesEn: 'Deep caries involving pulp; evaluate for root canal therapy and follow up percussion.'
      },
      {
        id: 'preset_perio_gingivitis',
        labelZh: '牙周炎＋牙齦發炎',
        labelEn: 'Periodontitis + Gingivitis',
        diseaseIds: ['periodontitis', 'gingivitis'],
        surfaces: ['B', 'L'],
        notesZh: '牙結石堆積合併牙周囊袋，安排全口洗牙與口腔衛教。',
        notesEn: 'Calculus with periodontal pocket; schedule scaling and oral hygiene instruction.'
      },
      {
        id: 'preset_cervical_sensitivity',
        labelZh: '牙頸部敏感＋磨損',
        labelEn: 'Cervical Sensitivity + Wear',
        diseaseIds: ['tooth_sensitivity', 'tooth_wear'],
        surfaces: ['B'],
        notesZh: '牙頸部楔狀缺損與冷熱敏感，建議去敏感塗劑或樹脂填補。',
        notesEn: 'Cervical abrasion with thermal sensitivity; apply desensitizer or composite restoration.'
      }
    ],
    eye: [
      {
        id: 'preset_dry_eye_conjunctivitis',
        labelZh: '乾眼症＋過敏性結膜炎',
        labelEn: 'Dry Eye + Allergic Conjunctivitis',
        diseaseIds: ['dry_eye', 'conjunctivitis'],
        notesZh: '結膜輕度充血、淚膜破裂時間縮短，開立人工淚液與抗過敏眼藥水。',
        notesEn: 'Mild conjunctival injection with reduced TBUT; prescribe artificial tears and anti-allergy drops.'
      },
      {
        id: 'preset_cataract_followup',
        labelZh: '白內障追蹤',
        labelEn: 'Cataract Follow-up',
        diseaseIds: ['cataract'],
        notesZh: '水晶體混濁度追蹤，衛教強光防護並定期複診視力變化。',
        notesEn: 'Monitor lens opacity; advise UV protection and regular visual acuity follow-up.'
      },
      {
        id: 'preset_glaucoma_check',
        labelZh: '青光眼眼壓追蹤',
        labelEn: 'Glaucoma IOP Follow-up',
        diseaseIds: ['glaucoma'],
        notesZh: '規則點藥控制眼壓，安排視野與視神經 OCT 追蹤檢查。',
        notesEn: 'Continue IOP-lowering drops; schedule visual field and RNFL OCT follow-up.'
      }
    ],
    body: [
      {
        id: 'preset_wound_suture',
        labelZh: '撕裂傷縫合／換藥',
        labelEn: 'Laceration Suture / Dressing',
        operationType: 'surgery',
        descZh: '傷口長度約 __ cm，局部清創並以縫線縫合 __ 針，無活動性出血，覆蓋無菌敷料。',
        descEn: 'Wound length approx __ cm; irrigated and sutured with __ stitches, hemostasis achieved, sterile dressing applied.',
        notesZh: '保持乾燥清潔，每日換藥，__ 天後回診拆線；若紅腫熱痛加劇請提早回診。',
        notesEn: 'Keep clean and dry, daily dressing change, suture removal in __ days; return early if infection signs worsen.'
      },
      {
        id: 'preset_lipoma_excision',
        labelZh: '皮下腫塊／粉瘤切除',
        labelEn: 'Subcutaneous Mass / Cyst Excision',
        operationType: 'surgery',
        descZh: '局部麻醉下完整切除約 __ x __ cm 皮下病灶，止血後分層縫合，檢體送病理化驗。',
        descEn: 'Complete excision of __ x __ cm subcutaneous lesion under local anesthesia, layered closure, specimen sent for pathology.',
        notesZh: '口服預防性抗生素與止痛藥，1 週後回診看病理報告與評估傷口。',
        notesEn: 'Prescribed oral analgesics/antibiotics; follow up in 1 week for wound check and pathology report.'
      },
      {
        id: 'preset_cellulitis_eval',
        labelZh: '紅腫熱痛／感染評估',
        labelEn: 'Erythema / Infection Assessment',
        operationType: 'examination',
        descZh: '局部紅斑範圍約 __ x __ cm，觸診微溫壓痛，無明顯波動感或化膿滲液。',
        descEn: 'Localized erythema approx __ x __ cm, warm and tender on palpation, no definite fluctuance or purulent discharge.',
        notesZh: '畫記紅腫邊界追蹤，開立口服抗生素並囑咐若範圍擴大或發燒即回診。',
        notesEn: 'Marked erythema border for monitoring; prescribed oral antibiotics, return if spreading or fever occurs.'
      },
      {
        id: 'preset_incision_drainage',
        labelZh: '膿瘍切開引流',
        labelEn: 'Abscess I&D',
        operationType: 'procedure',
        descZh: '局部消毒麻醉後切開引流膿液約 __ mL，生理食鹽水沖洗並置入引流紗布條。',
        descEn: 'Incision and drainage under local anesthesia, approx __ mL purulent fluid evacuated, saline irrigation and gauze packing.',
        notesZh: '48 小時內回診換藥與評估引流情形。',
        notesEn: 'Return within 48 hours for packing removal and wound re-evaluation.'
      }
    ],
    face: [
      {
        id: 'preset_face_botox',
        labelZh: '肉毒除皺／咬肌 (U)',
        labelEn: 'Botox (U)',
        operationType: 'injection',
        shortTag: '20U',
        descZh: '肉毒桿菌素注射 __ U。',
        descEn: 'Botulinum toxin injection __ U.',
        notesZh: '4 小時內勿平躺或揉壓，2 週後評估效果。',
        notesEn: 'Avoid lying flat or rubbing for 4h; review in 2 weeks.'
      },
      {
        id: 'preset_face_filler',
        labelZh: '玻尿酸／填充 (cc)',
        labelEn: 'Filler (cc)',
        operationType: 'injection',
        shortTag: '0.5cc',
        descZh: '玻尿酸填充 __ cc（層次：皮下／骨膜上），塑形對稱無血管異常。',
        descEn: 'HA filler __ cc, symmetric contour, good capillary refill.',
        notesZh: '1 週內避免高溫三溫暖與大力按壓。',
        notesEn: 'Avoid high heat and firm pressure for 1 week.'
      },
      {
        id: 'preset_face_laser',
        labelZh: '光電／電音波',
        labelEn: 'Laser / HIFU',
        operationType: 'laser',
        shortTag: '雷射',
        descZh: '局部光電／電音波施打 __ 發，能量設定 __。',
        descEn: 'Energy-based device __ shots, energy __.',
        notesZh: '加強保濕防曬，1 週內停用酸類保養品。',
        notesEn: 'Moisturize and use sun protection; pause acids for 1 week.'
      },
      {
        id: 'preset_face_suture',
        labelZh: '臉部切除／縫合／拆線',
        labelEn: 'Excision / Suture',
        operationType: 'surgery',
        shortTag: '縫合',
        descZh: '局部處置／縫合 __ 針（或拆線完成），傷口平整無滲血。',
        descEn: 'Local excision/closure (__ stitches) or suture removal, clean wound.',
        notesZh: '保持乾燥塗抹藥膏，__ 天後回診。',
        notesEn: 'Keep dry with ointment; follow up in __ days.'
      },
      {
        id: 'preset_face_derm',
        labelZh: '冷凍／點痣／消炎針',
        labelEn: 'Cryo / Mole / IL Steroid',
        operationType: 'derm',
        shortTag: '冷凍',
        descZh: '局部液態氮冷凍／雷射除痣／病灶內注射完成。',
        descEn: 'Localized cryotherapy / mole removal / intralesional injection.',
        notesZh: '結痂處勿摳除，自然脫落並注意防曬。',
        notesEn: 'Do not pick crusts; allow natural healing and protect from sun.'
      }
    ]
  };

  const CUSTOM_PRESETS_KEY = 'anatomy-custom-presets';
  let hostPresets = { teeth: [], eye: [], body: [], face: [] };

  function loadCustomPresets() {
    try {
      const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
      if (!raw) return { teeth: [], eye: [], body: [], face: [] };
      const parsed = JSON.parse(raw);
      return {
        teeth: Array.isArray(parsed.teeth) ? parsed.teeth : [],
        eye: Array.isArray(parsed.eye) ? parsed.eye : [],
        body: Array.isArray(parsed.body) ? parsed.body : [],
        face: Array.isArray(parsed.face) ? parsed.face : []
      };
    } catch (e) {
      return { teeth: [], eye: [], body: [], face: [] };
    }
  }

  function saveCustomPresets(map) {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(map));
      return true;
    } catch (e) {
      console.error('[ClinicalBridge] 儲存自訂範本失敗:', e);
      return false;
    }
  }

  function getPresets(systemId) {
    const key = systemId === 'primary_teeth' ? 'teeth' : systemId;
    const builtIn = CLINICAL_PRESETS[key] || [];
    const fromHost = (hostPresets && Array.isArray(hostPresets[key])) ? hostPresets[key] : [];
    const custom = (loadCustomPresets()[key] || []).map(p => ({ ...p, isCustom: true }));
    return [...builtIn, ...fromHost, ...custom];
  }

  function addCustomPreset(systemId, preset) {
    const key = systemId === 'primary_teeth' ? 'teeth' : systemId;
    if (!['teeth', 'eye', 'body', 'face'].includes(key)) return null;
    const map = loadCustomPresets();
    const item = {
      ...preset,
      id: preset.id || `custom_${Date.now().toString(36)}`,
      isCustom: true
    };
    map[key] = [...(map[key] || []), item];
    saveCustomPresets(map);
    return item;
  }

  function deleteCustomPreset(systemId, presetId) {
    const key = systemId === 'primary_teeth' ? 'teeth' : systemId;
    const map = loadCustomPresets();
    const before = (map[key] || []).length;
    map[key] = (map[key] || []).filter(p => p.id !== presetId);
    if (map[key].length === before) return false;
    saveCustomPresets(map);
    return true;
  }

  function setHostPresets(presetsBySystem) {
    if (!presetsBySystem || typeof presetsBySystem !== 'object') return;
    hostPresets = {
      teeth: Array.isArray(presetsBySystem.teeth) ? presetsBySystem.teeth : [],
      eye: Array.isArray(presetsBySystem.eye) ? presetsBySystem.eye : [],
      body: Array.isArray(presetsBySystem.body) ? presetsBySystem.body : [],
      face: Array.isArray(presetsBySystem.face) ? presetsBySystem.face : []
    };
  }

  function isOriginAllowed(origin) {
    if (!origin || origin === 'null') return false;
    return ALLOWED_ORIGIN_PATTERNS.some(re => re.test(origin));
  }

  /**
   * 複製純文字至剪貼簿（含 fallback）
   * @param {string} text
   * @returns {Promise<boolean>}
   */
  async function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (err) {
      console.error('[ClinicalBridge] 複製失敗:', err);
      return false;
    }
  }

  /**
   * 將當前 SVG 解剖圖（含選配畫筆疊加層）轉為高解析度 PNG DataURL
   * @param {SVGSVGElement} svgEl
   * @param {{overlayCanvas?: HTMLCanvasElement|null, backgroundColor?: string, scale?: number}} [opts]
   * @returns {Promise<string|null>}
   */
  function svgToPngDataUrl(svgEl, opts = {}) {
    return new Promise((resolve) => {
      if (!svgEl) {
        resolve(null);
        return;
      }
      try {
        const clone = svgEl.cloneNode(true);
        const rect = svgEl.getBoundingClientRect();
        const width = Math.max(Math.round(rect.width) || 800, 320);
        const height = Math.max(Math.round(rect.height) || 500, 240);
        const scale = opts.scale || 2;

        // 內聯所有相關 CSS 規則，避免匯出 SVG 遺失顏色與線條
        let cssText = '';
        Array.from(document.styleSheets || []).forEach(sheet => {
          try {
            Array.from(sheet.cssRules || []).forEach(rule => {
              cssText += rule.cssText + '\n';
            });
          } catch (e) {
            // 忽略跨網域 CSS（如 Font Awesome CDN）
          }
        });

        const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        styleEl.textContent = cssText;
        clone.insertBefore(styleEl, clone.firstChild);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(width));
        clone.setAttribute('height', String(height));

        const xml = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();

        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = width * scale;
            canvas.height = height * scale;
            const ctx = canvas.getContext('2d');
            const bg = opts.backgroundColor || (document.documentElement.getAttribute('data-theme') === 'dark' ? '#1e2430' : '#ffffff');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // 若有衛教畫筆層，一併疊加匯出
            if (opts.overlayCanvas && opts.overlayCanvas.width > 0 && opts.overlayCanvas.height > 0) {
              ctx.drawImage(opts.overlayCanvas, 0, 0, canvas.width, canvas.height);
            }

            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL('image/png'));
          } catch (err) {
            URL.revokeObjectURL(url);
            console.error('[ClinicalBridge] Canvas 繪製失敗:', err);
            resolve(null);
          }
        };

        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };

        img.src = url;
      } catch (error) {
        console.error('[ClinicalBridge] svgToPngDataUrl 失敗:', error);
        resolve(null);
      }
    });
  }

  /**
   * 讀取並解析 URL Query 啟動參數（對應 APIconnect.md）
   * @returns {{mode: string, system: string|null, encounterId: string|null, lang: string|null, theme: string|null}}
   */
  function parseLaunchParams() {
    const params = new URLSearchParams(window.location.search || '');
    const mode = params.get('mode') || 'standalone';
    const system = params.get('system');
    const encounterId = params.get('encounterId');
    const lang = params.get('lang');
    const theme = params.get('theme');
    return { mode, system, encounterId, lang, theme };
  }

  /**
   * DoctorConsultation 雙向對接橋接器
   */
  class DoctorConsultationBridge {
    constructor(app) {
      this.app = app;
      this.hostOrigin = null;
      this.launchParams = parseLaunchParams();
      this.isEmbed = this.launchParams.mode === 'embed';
      this._boundMessageHandler = this._onMessage.bind(this);
    }

    init() {
      window.addEventListener('message', this._boundMessageHandler);

      if (this.isEmbed) {
        document.body.classList.add('app--embed');
        const sendBtn = document.getElementById('send-to-host-btn');
        if (sendBtn) sendBtn.hidden = false;
      }

      // 套用 URL 啟動參數
      const { system, encounterId, lang, theme, mode } = this.launchParams;
      if (encounterId && this.app.recordManager) {
        this.app.recordManager.setCurrentEncounter(encounterId);
      }
      if (theme === 'dark' || theme === 'light') {
        if (typeof this.app.setTheme === 'function') this.app.setTheme(theme);
      }
      if (lang === 'en' || lang === 'zh') {
        if (typeof this.app.switchLanguage === 'function') this.app.switchLanguage(lang);
      }
      if (system && ['teeth', 'primary_teeth', 'eye', 'body', 'face'].includes(system)) {
        const tab = document.querySelector(`.system-tab[data-system="${system === 'primary_teeth' ? 'teeth' : system}"]`);
        if (tab) tab.click();
        if (system === 'primary_teeth' && typeof this.app.handleTeethTypeChange === 'function') {
          this.app.handleTeethTypeChange('primary');
        }
      }
      if (mode === 'education' && typeof this.app.setAppMode === 'function') {
        this.app.setAppMode('education');
      }

      this.postToHost('ANATOMY_READY', {
        encounterId: this.app.recordManager ? this.app.recordManager.getCurrentEncounterId() : 'default',
        system: this.app.currentSystemId || 'teeth',
        mode: this.launchParams.mode,
        capabilities: ['teeth', 'eye', 'body', 'face', 'tcm', 'tcm-blueprint-report', 'soap-export', 'png-snapshot', 'education-mode']
      });
    }

    _getTargetWindow() {
      if (window.parent && window.parent !== window) return window.parent;
      if (window.opener && !window.opener.closed) return window.opener;
      return null;
    }

    postToHost(type, payload) {
      const target = this._getTargetWindow();
      if (!target) return false;
      const targetOrigin = this.hostOrigin || '*';
      try {
        target.postMessage({
          source: 'anatomy-app',
          version: '1.0',
          type,
          payload
        }, targetOrigin);
        return true;
      } catch (e) {
        console.error('[DoctorConsultationBridge] postMessage 失敗:', e);
        return false;
      }
    }

    _onMessage(event) {
      if (!isOriginAllowed(event.origin)) return;
      const msg = event.data;
      if (!msg || msg.source !== 'doctor-consultation') return;
      this.hostOrigin = event.origin;

      if (msg.type === 'ANATOMY_INIT' && msg.payload) {
        const p = msg.payload;
        if (p.presets && typeof p.presets === 'object') {
          setHostPresets(p.presets);
        }
        if (p.encounterId && this.app.recordManager) {
          this.app.recordManager.setCurrentEncounter(p.encounterId, p.encounterLabel || p.encounterId);
          if (Array.isArray(p.records)) {
            this.app.recordManager.replaceAllAnnotations(p.records);
          }
          if (typeof this.app.refreshEncounterSelector === 'function') {
            this.app.refreshEncounterSelector();
          }
        }
        if (p.caseGroupId !== undefined) {
          if (typeof p.caseGroupId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(p.caseGroupId)) {
            this.app.currentTcmCaseGroupId = p.caseGroupId;
          } else {
            console.warn('[DoctorConsultationBridge] 拒絕不合法的 caseGroupId');
            return;
          }
        }
        if (p.theme === 'dark' || p.theme === 'light') {
          if (typeof this.app.setTheme === 'function') this.app.setTheme(p.theme);
        }
        if (p.lang === 'en' || p.lang === 'zh') {
          if (typeof this.app.switchLanguage === 'function') this.app.switchLanguage(p.lang);
        }
        if (p.system && ['teeth', 'primary_teeth', 'eye', 'body'].includes(p.system)) {
          const tab = document.querySelector(`.system-tab[data-system="${p.system === 'primary_teeth' ? 'teeth' : p.system}"]`);
          if (tab) tab.click();
        }
        if (typeof this.app.loadAndDisplayRecords === 'function') {
          this.app.loadAndDisplayRecords();
        }
      }
    }

    notifyChange() {
      if (!this.app.recordManager) return;
      const records = this.app.recordManager.getAllAnnotations();
      const soap = this.app.recordManager.generateSoapSummary();
      this.postToHost('ANATOMY_CHANGE', {
        encounterId: this.app.recordManager.getCurrentEncounterId(),
        count: records.length,
        summaryText: this.app.recordManager.generateClinicalSummary(),
        soap: {
          objective: soap.objective,
          assessment: soap.assessment,
          plan: soap.plan
        }
      });
    }

    async sendSavePayload() {
      if (!this.app.recordManager) return false;
      const records = this.app.recordManager.getAllAnnotations();
      const soap = this.app.recordManager.generateSoapSummary();
      const summaryText = this.app.recordManager.generateClinicalSummary();
      const svgEl = this.app.getCurrentSvgElement ? this.app.getCurrentSvgElement() : null;
      const overlayCanvas = document.getElementById('education-draw-canvas');
      const dataUrl = svgEl ? await svgToPngDataUrl(svgEl, { overlayCanvas }) : null;

      return this.postToHost('ANATOMY_SAVE', {
        encounterId: this.app.recordManager.getCurrentEncounterId(),
        savedAt: new Date().toISOString(),
        records,
        summaryText,
        soap: {
          objective: soap.objective,
          assessment: soap.assessment,
          plan: soap.plan
        },
        snapshot: dataUrl ? { format: 'png', dataUrl } : null
      });
    }
  }

  global.ClinicalBridge = {
    CLINICAL_PRESETS,
    getPresets,
    addCustomPreset,
    deleteCustomPreset,
    setHostPresets,
    copyTextToClipboard,
    svgToPngDataUrl,
    parseLaunchParams,
    DoctorConsultationBridge,
    isOriginAllowed
  };
})(typeof window !== 'undefined' ? window : this);
