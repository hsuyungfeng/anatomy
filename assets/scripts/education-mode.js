/* ================================================
   衛教與解剖教學圖例模組 (Patient Education & Drawing Layer)
   提供：
   1. 三大系統白話衛教解說資料庫（中英雙語）
   2. 內嵌向量解剖圖例（牙齒分層剖面、眼部結構、體表分級）
   3. 臨時衛教畫筆層（Pointer Events，支援滑鼠與觸控／手寫筆，不污染正式病歷）
   ================================================ */

(function (global) {
  'use strict';

  const TOOTH_TYPE_GUIDE = {
    incisor: {
      zh: {
        overview: '門齒位於口腔最前方，牙冠扁平鋒利，負責切斷食物與輔助發音、支撐唇部美觀。',
        issues: '前牙鄰接面齲齒、外傷斷裂、冷熱敏感與牙齦發炎。',
        warning: '若咬合劇痛、牙齒變色或外傷鬆動，請盡速就醫評估牙髓活性。'
      },
      en: {
        overview: 'Incisors sit at the front of the mouth with sharp edges for cutting food and supporting speech.',
        issues: 'Interproximal caries, traumatic chipping, thermal sensitivity, and gingivitis.',
        warning: 'Seek prompt care if severe biting pain, tooth discoloration, or trauma mobility occurs.'
      }
    },
    canine: {
      zh: {
        overview: '犬齒牙根最長且穩固，位於口角轉折處，負責撕裂食物並引導側方咬合保護後牙。',
        issues: '牙頸部楔狀磨損（刷牙力道過大）、牙齦退縮與敏感。',
        warning: '若牙頸部凹陷加劇或持續酸痛，應評估去敏感或樹脂修補。'
      },
      en: {
        overview: 'Canines have the longest roots and guide lateral occlusion while tearing food.',
        issues: 'Cervical abrasion from hard brushing, gum recession, and hypersensitivity.',
        warning: 'Consult a dentist if cervical notching deepens or sensitivity persists.'
      }
    },
    premolar: {
      zh: {
        overview: '小臼齒介於犬齒與大臼齒之間，具備雙咬頭，負責初步搗碎與研磨食物。',
        issues: '咬合面溝隙蛀牙、鄰接面蛀牙與咬裂傷。',
        warning: '咬到硬物瞬間刺痛可能是牙隱裂徵兆，建議儘早檢查。'
      },
      en: {
        overview: 'Premolars sit between canines and molars with dual cusps for crushing food.',
        issues: 'Pit-and-fissure caries, interproximal decay, and cracked tooth syndrome.',
        warning: 'Sharp pain on biting hard food may indicate a crack; evaluate early.'
      }
    },
    molar: {
      zh: {
        overview: '大臼齒位於口腔後方，咬合面寬大且具多牙根，承擔最主要的咀嚼研磨力量。',
        issues: '深層咬合面齲齒、牙髓炎、牙周囊袋發炎與智齒阻生。',
        warning: '自發性夜間抽痛、臉頰腫脹或牙齦長膿包時，請立即就醫治療。'
      },
      en: {
        overview: 'Molars have broad chewing surfaces and multiple roots bearing primary mastication forces.',
        issues: 'Deep occlusal caries, pulpitis, periodontal pockets, and impacted wisdom teeth.',
        warning: 'Spontaneous night pain, facial swelling, or gum abscess requires urgent dental care.'
      }
    }
  };

  const BODY_AREA_GUIDE = {
    head: {
      zh: {
        overview: '頭臉部血管神經分布密集，表淺傷口癒合快但需注意疤痕美觀與神經功能。',
        issues: '撕裂傷、皮脂囊腫（粉瘤）、擦傷與局部過敏性皮膚炎。',
        warning: '合併視力模糊、劇烈頭痛、暈眩或傷口持續滲血時，應立即就醫。'
      },
      en: {
        overview: 'The head and face have rich blood supply; wounds heal quickly but need careful cosmetic and nerve assessment.',
        issues: 'Lacerations, sebaceous cysts, abrasions, and localized dermatitis.',
        warning: 'Seek urgent care for vision changes, severe headache, dizziness, or persistent bleeding.'
      }
    },
    neck: {
      zh: {
        overview: '頸部包含氣管、大血管、甲狀腺與頸椎結構，軟組織腫塊或外傷需審慎評估深層影響。',
        issues: '表淺淋巴結腫大、肌肉拉傷、粉瘤與局部皮膚發炎。',
        warning: '若伴隨呼吸吞嚥困難、聲音沙啞或腫塊快速增大，請立即就醫。'
      },
      en: {
        overview: 'The neck houses vital airway, vascular, and thyroid structures requiring careful evaluation.',
        issues: 'Superficial lymphadenopathy, muscle strain, epidermoid cysts, and skin irritation.',
        warning: 'Seek immediate care if breathing/swallowing difficulty, hoarseness, or rapid swelling occurs.'
      }
    },
    torso: {
      zh: {
        overview: '軀幹涵蓋胸壁、腹壁與鼠蹊區，體表病灶需區分單純皮膚皮下問題或深部臟器牽涉痛。',
        issues: '脂肪瘤、帶狀皰疹水皰、表淺外傷、術後傷口照護與腹股溝腫塊。',
        warning: '若伴隨發燒、紅腫範圍快速擴大、胸悶喘或劇烈腹痛，請立即就醫。'
      },
      en: {
        overview: 'The torso covers chest, abdomen, and groin; surface lesions must be distinguished from deeper visceral causes.',
        issues: 'Lipomas, herpes zoster rash, superficial trauma, surgical wounds, and groin masses.',
        warning: 'Seek urgent evaluation for fever, spreading redness, chest tightness, or severe abdominal pain.'
      }
    },
    limb: {
      zh: {
        overview: '四肢關節活動度大，外傷與手術傷口易受張力拉扯，需兼顧肌腱活動與末梢循環。',
        issues: '切割撕裂傷、蜂窩性組織炎、扭挫傷、甲溝炎與皮下腫塊。',
        warning: '若肢體麻木無力、指端發紫冰冷、紅腫熱痛蔓延或發燒，請立即就醫。'
      },
      en: {
        overview: 'Limb wounds experience high movement tension; always monitor tendon motion and distal circulation.',
        issues: 'Lacerations, cellulitis, sprains/contusions, paronychia, and subcutaneous lumps.',
        warning: 'Seek prompt care for numbness, cold/pale digits, spreading erythema, or fever.'
      }
    }
  };

  /**
   * 產生內嵌解剖教學圖例 SVG（離線可用、深淺色相容）
   * @param {'teeth'|'eye'|'body'} system
   * @param {boolean} isEn
   * @returns {string}
   */
  function buildSchematicSvg(system, isEn) {
    if (system === 'teeth') {
      return `
        <svg viewBox="0 0 280 120" class="edu-schematic-svg" role="img" aria-label="${isEn ? 'Tooth layers schematic' : '牙齒分層結構圖例'}">
          <rect x="0" y="0" width="280" height="120" rx="8" fill="var(--color-bg-secondary, #f4f7fb)"/>
          <!-- 牙齦 -->
          <path d="M22,68 Q55,54 88,68 L88,110 L22,110 Z" fill="#f7b2b7" opacity="0.85"/>
          <!-- 牙釉質 -->
          <path d="M35,56 C30,22 46,16 55,22 C64,16 80,22 75,56 C72,72 68,94 64,104 C60,104 58,82 55,82 C52,82 50,104 46,104 C42,94 38,72 35,56 Z" fill="#ffffff" stroke="#334155" stroke-width="2"/>
          <!-- 牙本質 -->
          <path d="M41,54 C38,30 48,25 55,30 C62,25 72,30 69,54 C67,68 64,86 61,95 C58,95 57,76 55,76 C53,76 52,95 49,95 C46,86 43,68 41,54 Z" fill="#fde68a" stroke="#b45309" stroke-width="1"/>
          <!-- 牙髓神經 -->
          <path d="M49,54 C48,40 52,38 55,41 C58,38 62,40 61,54 C60,65 58,82 57,89 C55,89 56,70 55,70 C54,70 55,89 53,89 C52,82 50,65 49,54 Z" fill="#ef4444" opacity="0.85"/>
          <!-- 圖例標示線 -->
          <line x1="72" y1="26" x2="128" y2="26" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="30" font-size="11" fill="currentColor">${isEn ? 'Enamel (Outer)' : '牙釉質（最外層）'}</text>
          <line x1="68" y1="48" x2="128" y2="48" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="52" font-size="11" fill="currentColor">${isEn ? 'Dentin (Sensitive)' : '牙本質（敏感層）'}</text>
          <line x1="59" y1="68" x2="128" y2="68" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="72" font-size="11" fill="currentColor">${isEn ? 'Pulp & Nerve' : '牙髓神經血管'}</text>
          <line x1="82" y1="92" x2="128" y2="92" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="96" font-size="11" fill="currentColor">${isEn ? 'Gingiva (Gum)' : '牙齦與牙周組織'}</text>
        </svg>
      `;
    }
    if (system === 'eye') {
      return `
        <svg viewBox="0 0 280 120" class="edu-schematic-svg" role="img" aria-label="${isEn ? 'Eye optical pathway schematic' : '眼球光路與結構圖例'}">
          <rect x="0" y="0" width="280" height="120" rx="8" fill="var(--color-bg-secondary, #f4f7fb)"/>
          <circle cx="62" cy="60" r="36" fill="#ffffff" stroke="#334155" stroke-width="2"/>
          <path d="M29,44 C20,54 20,66 29,76" fill="none" stroke="#0284c7" stroke-width="3"/>
          <ellipse cx="44" cy="60" rx="6" ry="15" fill="#bae6fd" stroke="#0369a1" stroke-width="1.5"/>
          <path d="M84,32 A36,36 0 0,1 84,88" fill="none" stroke="#f59e0b" stroke-width="3"/>
          <rect x="96" y="54" width="18" height="12" rx="3" fill="#fca5a5" stroke="#b91c1c" stroke-width="1"/>
          <line x1="25" y1="45" x2="128" y2="26" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="30" font-size="11" fill="currentColor">${isEn ? 'Cornea (Refraction)' : '角膜（光線入口）'}</text>
          <line x1="48" y1="54" x2="128" y2="52" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="56" font-size="11" fill="currentColor">${isEn ? 'Lens (Focus)' : '水晶體（對焦調節）'}</text>
          <line x1="92" y1="74" x2="128" y2="76" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="80" font-size="11" fill="currentColor">${isEn ? 'Retina (Imaging)' : '視網膜（感光成像）'}</text>
          <line x1="112" y1="62" x2="128" y2="100" stroke="#475569" stroke-dasharray="2,2"/>
          <text x="134" y="104" font-size="11" fill="currentColor">${isEn ? 'Optic Nerve' : '視神經（訊號傳導）'}</text>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 280 120" class="edu-schematic-svg" role="img" aria-label="${isEn ? 'Skin and tissue layers schematic' : '體表皮膚與皮下組織層圖例'}">
        <rect x="0" y="0" width="280" height="120" rx="8" fill="var(--color-bg-secondary, #f4f7fb)"/>
        <rect x="18" y="20" width="96" height="18" rx="3" fill="#fed7aa" stroke="#9a3412" stroke-width="1"/>
        <rect x="18" y="38" width="96" height="28" rx="3" fill="#fecaca" stroke="#991b1b" stroke-width="1"/>
        <rect x="18" y="66" width="96" height="24" rx="3" fill="#fef08a" stroke="#854d0e" stroke-width="1"/>
        <rect x="18" y="90" width="96" height="16" rx="3" fill="#fca5a5" stroke="#7f1d1d" stroke-width="1"/>
        <text x="128" y="33" font-size="11" fill="currentColor">${isEn ? 'Epidermis (Surface)' : '表皮層（擦傷／淺表）'}</text>
        <text x="128" y="56" font-size="11" fill="currentColor">${isEn ? 'Dermis (Vessels/Nerve)' : '真皮層（縫合／疼痛）'}</text>
        <text x="128" y="82" font-size="11" fill="currentColor">${isEn ? 'Subcutis (Lipoma/Cyst)' : '皮下脂肪（粉瘤／脂肪瘤）'}</text>
        <text x="128" y="102" font-size="11" fill="currentColor">${isEn ? 'Muscle / Fascia' : '肌膜層（深部組織）'}</text>
      </svg>
    `;
  }

  /**
   * 查詢特定結構的衛教解說內容
   */
  function getEducationCardData(system, structureInfo, isEn) {
    const normSys = system === 'primary_teeth' ? 'teeth' : system;

    if (normSys === 'teeth') {
      const fdi = Number(structureInfo.fdi || 0);
      const pos = fdi % 10;
      let typeKey = 'molar';
      if (pos === 1 || pos === 2) typeKey = 'incisor';
      else if (pos === 3) typeKey = 'canine';
      else if (pos === 4 || pos === 5) typeKey = 'premolar';
      const guide = TOOTH_TYPE_GUIDE[typeKey][isEn ? 'en' : 'zh'];
      return {
        title: (isEn && structureInfo.nameEn) ? structureInfo.nameEn : (structureInfo.name || `#${fdi}`),
        subtitle: fdi ? `FDI #${fdi}` : '',
        overview: guide.overview,
        issues: guide.issues,
        warning: guide.warning
      };
    }

    if (normSys === 'eye') {
      const desc = (typeof getEyeStructureDescription === 'function' && structureInfo.structureId)
        ? getEyeStructureDescription(structureInfo.structureId)
        : null;
      const sideLabel = structureInfo.side === 'left'
        ? (isEn ? 'Left Eye (OS)' : '左眼 (OS)')
        : (isEn ? 'Right Eye (OD)' : '右眼 (OD)');
      return {
        title: (isEn && (structureInfo.nameEn || desc?.nameEn))
          ? (structureInfo.nameEn || desc.nameEn)
          : (structureInfo.name || desc?.name || structureInfo.structureId),
        subtitle: sideLabel,
        overview: isEn
          ? (desc?.descriptionEn || 'Important ocular anatomical structure involved in vision and eye protection.')
          : (desc?.description || '眼球重要解剖結構，負責視覺成像或保護眼表功能。'),
        issues: isEn
          ? 'Inflammation, dry eye, refractive changes, elevated eye pressure, or age-related degeneration.'
          : '發炎充血、乾眼不適、視力模糊、眼壓升高或退化性病變。',
        warning: isEn
          ? 'Sudden vision loss, flashes/floaters, severe eye pain, or photophobia requires urgent ophthalmic care.'
          : '若突發視力驟降、閃光飛蚊暴增、劇烈眼痛頭痛或嚴重畏光，請立即就醫。'
      };
    }

    // body
    const id = String(structureInfo.id || '');
    let areaKey = 'limb';
    if (id.startsWith('head')) areaKey = 'head';
    else if (id.startsWith('neck')) areaKey = 'neck';
    else if (id.startsWith('chest') || id.startsWith('abdomen') || id.startsWith('groin') || id.startsWith('back') || id === 'torso') areaKey = 'torso';
    const guide = BODY_AREA_GUIDE[areaKey][isEn ? 'en' : 'zh'];
    const sideText = structureInfo.side === 'left'
      ? (isEn ? 'Left' : '左側')
      : structureInfo.side === 'right'
      ? (isEn ? 'Right' : '右側')
      : (isEn ? 'Midline' : '中線');
    return {
      title: (isEn && structureInfo.name_en) ? structureInfo.name_en : (structureInfo.name || id),
      subtitle: sideText,
      overview: guide.overview,
      issues: guide.issues,
      warning: guide.warning
    };
  }

  /**
   * 衛教臨時畫筆層（覆蓋於目標容器上方，支援主圖與放大講解視窗）
   */
  class EducationDrawingLayer {
    constructor(viewerEl, canvasId = 'education-draw-canvas') {
      this.viewerEl = viewerEl;
      this.canvasId = canvasId;
      this.canvas = null;
      this.ctx = null;
      this.enabled = false;
      this.drawing = false;
      this.strokeColor = '#e11d48';
      this.strokeWidth = 3.5;
      this._initCanvas();
    }

    _initCanvas() {
      if (!this.viewerEl) return;
      let canvas = document.getElementById(this.canvasId);
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = this.canvasId;
        canvas.className = 'education-draw-canvas';
        this.viewerEl.appendChild(canvas);
      }
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.resize();

      canvas.addEventListener('pointerdown', (e) => this._onDown(e));
      canvas.addEventListener('pointermove', (e) => this._onMove(e));
      window.addEventListener('pointerup', () => { this.drawing = false; });
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      if (!this.canvas || !this.viewerEl) return;
      const rect = this.viewerEl.getBoundingClientRect();
      const w = Math.max(Math.round(rect.width), 1);
      const h = Math.max(Math.round(rect.height), 1);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (this.canvas) {
        this.resize();
        this.canvas.classList.toggle('is-active', this.enabled);
      }
    }

    setColor(color) {
      if (color) this.strokeColor = color;
    }

    clear() {
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    _getPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    _onDown(e) {
      if (!this.enabled || !this.ctx) return;
      e.preventDefault();
      this.drawing = true;
      const pt = this._getPoint(e);
      this.ctx.beginPath();
      this.ctx.moveTo(pt.x, pt.y);
      this.ctx.strokeStyle = this.strokeColor;
      this.ctx.lineWidth = this.strokeWidth;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
    }

    _onMove(e) {
      if (!this.enabled || !this.drawing || !this.ctx) return;
      e.preventDefault();
      const pt = this._getPoint(e);
      this.ctx.lineTo(pt.x, pt.y);
      this.ctx.stroke();
    }
  }

  global.EducationMode = {
    buildSchematicSvg,
    getEducationCardData,
    EducationDrawingLayer
  };
})(typeof window !== 'undefined' ? window : this);
