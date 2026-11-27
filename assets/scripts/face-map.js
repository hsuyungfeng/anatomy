/* ================================================
   臉部結構化 SVG 圖模組 (FaceMap)
   涵蓋臉部外科小手術、一般處置與醫美微整之細分區
   特色：
   - 醒目左右防呆視覺區隔（病患右側 R 橘紅 / 病患左側 L 藍）
   - 正面（雙側對稱）＋ 側面輪廓（山根、下顎線、雙下巴）
   - 支援於圖上直接渲染簡短標記膠囊（如 R 20U、拆線、冷凍）
   ================================================ */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const REGIONS = [
    // 上臉
    { id: 'face-forehead', nameZh: '額頭', nameEn: 'Forehead', side: 'mid', cx: 240, cy: 112, path: 'M158,128 Q166,76 240,72 Q314,76 322,128 Q280,142 240,142 Q200,142 158,128 Z' },
    { id: 'face-glabella', nameZh: '眉間', nameEn: 'Glabella', side: 'mid', cx: 240, cy: 162, path: 'M222,144 L258,144 L255,180 L225,180 Z' },
    { id: 'face-brow-r', nameZh: '右眉', nameEn: 'Right Brow', side: 'right', pair: 'face-brow-l', cx: 184, cy: 158, path: 'M148,162 Q184,142 220,158 Q186,168 148,168 Z' },
    { id: 'face-brow-l', nameZh: '左眉', nameEn: 'Left Brow', side: 'left', pair: 'face-brow-r', cx: 296, cy: 158, path: 'M260,158 Q296,142 332,162 L332,168 Q294,168 260,158 Z' },
    { id: 'face-temple-r', nameZh: '右太陽穴', nameEn: 'Right Temple', side: 'right', pair: 'face-temple-l', cx: 132, cy: 168, path: 'M116,138 Q138,132 148,154 L144,202 Q122,202 114,174 Z' },
    { id: 'face-temple-l', nameZh: '左太陽穴', nameEn: 'Left Temple', side: 'left', pair: 'face-temple-r', cx: 348, cy: 168, path: 'M332,154 Q342,132 364,138 L366,174 Q358,202 336,202 Z' },
    { id: 'face-crows-r', nameZh: '右魚尾紋', nameEn: 'Right Crow\'s Feet', side: 'right', pair: 'face-crows-l', cx: 146, cy: 204, path: 'M130,190 L160,192 L158,218 L130,214 Z' },
    { id: 'face-crows-l', nameZh: '左魚尾紋', nameEn: 'Left Crow\'s Feet', side: 'left', pair: 'face-crows-r', cx: 334, cy: 204, path: 'M320,192 L350,190 L350,214 L322,218 Z' },

    // 眼周
    { id: 'face-eyelid-r', nameZh: '右上眼皮', nameEn: 'Right Upper Eyelid', side: 'right', pair: 'face-eyelid-l', cx: 186, cy: 186, path: 'M158,192 Q186,172 216,192 Q186,198 158,192 Z' },
    { id: 'face-eyelid-l', nameZh: '左上眼皮', nameEn: 'Left Upper Eyelid', side: 'left', pair: 'face-eyelid-r', cx: 294, cy: 186, path: 'M264,192 Q294,172 322,192 Q294,198 264,192 Z' },
    { id: 'face-teartrough-r', nameZh: '右淚溝／眼袋', nameEn: 'Right Tear Trough', side: 'right', pair: 'face-teartrough-l', cx: 186, cy: 222, path: 'M158,212 Q186,222 216,212 L212,236 Q186,242 160,232 Z' },
    { id: 'face-teartrough-l', nameZh: '左淚溝／眼袋', nameEn: 'Left Tear Trough', side: 'left', pair: 'face-teartrough-r', cx: 294, cy: 222, path: 'M264,212 Q294,222 322,212 L320,232 Q294,242 268,236 Z' },

    // 中臉與鼻
    { id: 'face-nose-bridge', nameZh: '山根／鼻背', nameEn: 'Nasal Bridge', side: 'mid', cx: 240, cy: 226, path: 'M228,184 L252,184 L256,262 L224,262 Z' },
    { id: 'face-nose-tip', nameZh: '鼻頭／鼻翼', nameEn: 'Nose Tip & Ala', side: 'mid', cx: 240, cy: 280, path: 'M216,264 L264,264 Q274,284 260,294 Q240,302 220,294 Q206,284 216,264 Z' },
    { id: 'face-cheek-r', nameZh: '右蘋果肌／臉頰', nameEn: 'Right Cheek / Malar', side: 'right', pair: 'face-cheek-l', cx: 166, cy: 268, path: 'M128,236 Q168,236 206,244 L196,296 Q156,304 126,282 Z' },
    { id: 'face-cheek-l', nameZh: '左蘋果肌／臉頰', nameEn: 'Left Cheek / Malar', side: 'left', pair: 'face-cheek-r', cx: 314, cy: 268, path: 'M274,244 Q312,236 352,236 L354,282 Q324,304 284,296 Z' },
    { id: 'face-nasolabial-r', nameZh: '右法令紋', nameEn: 'Right Nasolabial Fold', side: 'right', pair: 'face-nasolabial-l', cx: 204, cy: 314, path: 'M208,286 L222,296 L204,344 L188,334 Z' },
    { id: 'face-nasolabial-l', nameZh: '左法令紋', nameEn: 'Left Nasolabial Fold', side: 'left', pair: 'face-nasolabial-r', cx: 276, cy: 314, path: 'M272,286 L292,334 L276,344 L258,296 Z' },
    { id: 'face-buccal-r', nameZh: '右頰凹', nameEn: 'Right Buccal Hollow', side: 'right', pair: 'face-buccal-l', cx: 158, cy: 326, path: 'M130,296 L186,302 L182,354 L138,348 Z' },
    { id: 'face-buccal-l', nameZh: '左頰凹', nameEn: 'Left Buccal Hollow', side: 'left', pair: 'face-buccal-r', cx: 322, cy: 326, path: 'M294,302 L350,296 L342,348 L298,354 Z' },

    // 下臉、唇與下顎
    { id: 'face-lips', nameZh: '嘴唇', nameEn: 'Lips', side: 'mid', cx: 240, cy: 344, path: 'M204,342 Q222,326 240,334 Q258,326 276,342 Q258,364 240,364 Q222,364 204,342 Z' },
    { id: 'face-marionette-r', nameZh: '右木偶紋', nameEn: 'Right Marionette Line', side: 'right', pair: 'face-marionette-l', cx: 196, cy: 378, path: 'M186,356 L208,358 L204,404 L184,398 Z' },
    { id: 'face-marionette-l', nameZh: '左木偶紋', nameEn: 'Left Marionette Line', side: 'left', pair: 'face-marionette-r', cx: 284, cy: 378, path: 'M272,358 L294,356 L296,398 L276,404 Z' },
    { id: 'face-chin', nameZh: '下巴', nameEn: 'Chin', side: 'mid', cx: 240, cy: 408, path: 'M208,380 L272,380 Q268,434 240,438 Q212,434 208,380 Z' },
    { id: 'face-masseter-r', nameZh: '右咬肌', nameEn: 'Right Masseter', side: 'right', pair: 'face-masseter-l', cx: 146, cy: 376, path: 'M126,352 L174,358 L168,408 Q138,400 126,352 Z' },
    { id: 'face-masseter-l', nameZh: '左咬肌', nameEn: 'Left Masseter', side: 'left', pair: 'face-masseter-r', cx: 334, cy: 376, path: 'M306,358 L354,352 Q342,400 312,408 Z' },
    { id: 'face-jawline-r', nameZh: '右下顎線', nameEn: 'Right Jawline', side: 'right', pair: 'face-jawline-l', cx: 176, cy: 422, path: 'M144,404 L204,424 L198,442 Q160,432 138,412 Z' },
    { id: 'face-jawline-l', nameZh: '左下顎線', nameEn: 'Left Jawline', side: 'left', pair: 'face-jawline-r', cx: 304, cy: 422, path: 'M276,424 L336,404 L342,412 Q320,432 282,442 Z' },
    { id: 'face-submental', nameZh: '雙下巴／頸部', nameEn: 'Submental / Neck', side: 'mid', cx: 240, cy: 472, path: 'M186,446 Q240,456 294,446 L306,506 L174,506 Z' },

    // 耳部
    { id: 'face-ear-r', nameZh: '右耳', nameEn: 'Right Ear', side: 'right', pair: 'face-ear-l', cx: 98, cy: 256, path: 'M108,214 Q84,218 86,258 Q88,296 110,298 Z' },
    { id: 'face-ear-l', nameZh: '左耳', nameEn: 'Left Ear', side: 'left', pair: 'face-ear-r', cx: 382, cy: 256, path: 'M372,214 Q396,218 394,258 Q392,296 370,298 Z' }
  ];

  const REGION_MAP = {};
  REGIONS.forEach(r => { REGION_MAP[r.id] = r; });

  const SURGICAL_REGIONS = [
    { id: 'face-surg-forehead', nameZh: '額部', nameEn: 'Forehead', side: 'mid', pair: null, cx: 240, cy: 114, path: 'M150,138 C160,70 240,64 330,138 C280,152 200,152 150,138 Z' },
    { id: 'face-surg-temple-r', nameZh: '右太陽穴', nameEn: 'Right Temple', side: 'right', pair: null, cx: 132, cy: 164, path: 'M114,142 C126,134 146,142 146,168 L142,204 C122,200 114,174 114,142 Z' },
    { id: 'face-surg-temple-l', nameZh: '左太陽穴', nameEn: 'Left Temple', side: 'left', pair: null, cx: 348, cy: 164, path: 'M334,168 C334,142 354,134 366,142 C366,174 358,200 338,204 L334,168 Z' },
    { id: 'face-surg-periorbital-r', nameZh: '右眼周', nameEn: 'Right Periorbital', side: 'right', pair: null, cx: 184, cy: 194, path: 'M150,168 C184,154 216,166 214,188 L212,216 C184,222 152,214 150,194 Z' },
    { id: 'face-surg-periorbital-l', nameZh: '左眼周', nameEn: 'Left Periorbital', side: 'left', pair: null, cx: 296, cy: 194, path: 'M266,188 C264,166 296,154 330,168 L330,194 C328,214 296,222 268,216 Z' },
    { id: 'face-surg-nose', nameZh: '鼻部', nameEn: 'Nose', side: 'mid', pair: null, cx: 240, cy: 246, path: 'M222,184 L258,184 L264,284 C254,296 226,296 216,284 Z' },
    { id: 'face-surg-cheek-r', nameZh: '右臉頰', nameEn: 'Right Cheek', side: 'right', pair: null, cx: 164, cy: 288, path: 'M126,224 L208,240 L204,316 C166,340 132,324 124,284 Z' },
    { id: 'face-surg-cheek-l', nameZh: '左臉頰', nameEn: 'Left Cheek', side: 'left', pair: null, cx: 316, cy: 288, path: 'M272,240 L354,224 L356,284 C348,324 314,340 276,316 Z' },
    { id: 'face-surg-lips', nameZh: '唇部', nameEn: 'Lips', side: 'mid', pair: null, cx: 240, cy: 344, path: 'M208,336 C224,324 256,324 272,336 C268,366 212,366 208,336 Z' },
    { id: 'face-surg-chin', nameZh: '下巴', nameEn: 'Chin', side: 'mid', pair: null, cx: 240, cy: 406, path: 'M204,374 C224,368 256,368 276,374 C272,434 208,434 204,374 Z' },
    { id: 'face-surg-jaw-r', nameZh: '右下顎', nameEn: 'Right Jaw', side: 'right', pair: null, cx: 158, cy: 396, path: 'M126,346 L200,366 L196,428 C158,424 130,392 126,346 Z' },
    { id: 'face-surg-jaw-l', nameZh: '左下顎', nameEn: 'Left Jaw', side: 'left', pair: null, cx: 322, cy: 396, path: 'M280,366 L354,346 C350,392 322,424 284,428 Z' },
    { id: 'face-surg-ear-r', nameZh: '右耳', nameEn: 'Right Ear', side: 'right', pair: null, cx: 98, cy: 256, path: 'M108,214 C84,218 86,258 88,296 C100,298 108,276 108,214 Z' },
    { id: 'face-surg-ear-l', nameZh: '左耳', nameEn: 'Left Ear', side: 'left', pair: null, cx: 382, cy: 256, path: 'M372,214 C396,218 394,258 392,296 C380,298 372,276 372,214 Z' },
    { id: 'face-surg-neck', nameZh: '頸部', nameEn: 'Neck', side: 'mid', pair: null, cx: 240, cy: 476, path: 'M176,442 C210,454 270,454 304,442 L312,508 L168,508 Z' }
  ];
  SURGICAL_REGIONS.forEach(r => { REGION_MAP[r.id] = r; });

  function el(name, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  function render(container, options = {}) {
    if (!container) return null;
    const isEn = options.lang === 'en';
    container.innerHTML = '';

    const svg = el('svg', {
      viewBox: '0 0 480 530',
      class: 'face-map-svg',
      role: 'img',
      'aria-label': isEn ? 'Face anatomical diagram' : '臉部解剖與處置分區圖'
    }, container);

    // 左右防呆淡色背景帶（畫面左 = 病患右側 R 暖橘紅；畫面右 = 病患左側 L 冷藍）
    el('rect', { x: 8, y: 36, width: 230, height: 484, rx: 12, class: 'face-zone-bg face-zone-bg--right' }, svg);
    el('rect', { x: 242, y: 36, width: 230, height: 484, rx: 12, class: 'face-zone-bg face-zone-bg--left' }, svg);
    el('line', { x1: 240, y1: 38, x2: 240, y2: 518, class: 'face-midline-guide' }, svg);

    // 頂部醒目左右防呆標示
    const rBanner = el('g', { class: 'face-side-banner face-side-banner--right' }, svg);
    el('rect', { x: 18, y: 8, width: 176, height: 24, rx: 12 }, rBanner);
    el('text', { x: 106, y: 24, 'text-anchor': 'middle', class: 'face-side-banner__text' }, rBanner).textContent =
      isEn ? '◀ Patient Right (R)' : '◀ 病患右側 (R)';

    const lBanner = el('g', { class: 'face-side-banner face-side-banner--left' }, svg);
    el('rect', { x: 286, y: 8, width: 176, height: 24, rx: 12 }, lBanner);
    el('text', { x: 374, y: 24, 'text-anchor': 'middle', class: 'face-side-banner__text' }, lBanner).textContent =
      isEn ? 'Patient Left (L) ▶' : '病患左側 (L) ▶';

    // 臉部寫實基礎外輪廓
    el('path', {
      d: 'M112,216 C106,120 156,56 240,54 C324,56 374,120 368,216 C366,290 360,368 332,414 C302,442 268,452 240,454 C212,452 178,442 148,414 C120,368 114,290 112,216 Z',
      class: 'face-head-outline'
    }, svg);

    // 眼睛參考線條（非互動裝飾，幫助醫師瞬間對位）
    el('ellipse', { cx: 186, cy: 202, rx: 22, ry: 8, class: 'face-eye-ref' }, svg);
    el('circle', { cx: 186, cy: 202, r: 5, class: 'face-pupil-ref' }, svg);
    el('ellipse', { cx: 294, cy: 202, rx: 22, ry: 8, class: 'face-eye-ref' }, svg);
    el('circle', { cx: 294, cy: 202, r: 5, class: 'face-pupil-ref' }, svg);

    const mode = options.mode || 'aesthetic';
    const multiSelect = options.multiSelect !== undefined ? Boolean(options.multiSelect) : (mode === 'aesthetic');
    let mirrorEnabled = options.bilateralMirror !== undefined ? Boolean(options.bilateralMirror) : true;
    const activeRegions = (mode === 'surgical') ? SURGICAL_REGIONS : REGIONS;

    const groups = new Map();
    const badgesLayer = el('g', { class: 'face-badges-layer' }, svg);

    activeRegions.forEach(reg => {
      const label = isEn ? reg.nameEn : reg.nameZh;
      const g = el('g', {
        class: `region face-region face-region--${reg.side}`,
        'data-region': reg.id,
        'data-side': reg.side,
        tabindex: '0',
        role: 'button',
        'aria-label': label,
        'aria-pressed': 'false'
      }, svg);

      el('path', { d: reg.path, class: 'face-region__shape' }, g);
      el('title', {}, g).textContent = label;
      groups.set(reg.id, g);
    });

    // 確保標記膠囊層永遠在最上層
    svg.appendChild(badgesLayer);

    // 底部 hover 預覽文字條
    const hoverBar = el('text', {
      x: 240,
      y: 525,
      'text-anchor': 'middle',
      class: 'face-hover-label'
    }, svg);

    let selectedId = null;
    const selectedRegionIds = new Set();

    function updateSelectionUI() {
      groups.forEach((g, id) => {
        const isSelected = selectedRegionIds.has(id);
        g.classList.toggle('is-multi-selected', isSelected);
        if (multiSelect) {
          g.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        }
      });
    }

    function notifySelectionChange() {
      if (typeof options.onSelectionChange === 'function') {
        const list = Array.from(selectedRegionIds).map(id => REGION_MAP[id]).filter(Boolean);
        options.onSelectionChange(list);
      }
    }

    function toggleRegionSelection(id) {
      const reg = REGION_MAP[id];
      if (!reg) return;

      if (mirrorEnabled && reg.pair && REGION_MAP[reg.pair]) {
        const pairId = reg.pair;
        const isAlreadySelected = selectedRegionIds.has(id);
        if (isAlreadySelected) {
          selectedRegionIds.delete(id);
          selectedRegionIds.delete(pairId);
        } else {
          selectedRegionIds.add(id);
          selectedRegionIds.add(pairId);
        }
      } else {
        if (selectedRegionIds.has(id)) {
          selectedRegionIds.delete(id);
        } else {
          selectedRegionIds.add(id);
        }
      }

      updateSelectionUI();
      notifySelectionChange();
    }

    function getSelectedRegions() {
      return Array.from(selectedRegionIds).map(id => REGION_MAP[id]).filter(Boolean);
    }

    function clearSelection() {
      selectedRegionIds.clear();
      updateSelectionUI();
      notifySelectionChange();
    }

    function setMirror(enabled) {
      mirrorEnabled = Boolean(enabled);
    }

    function select(id, opts = {}) {
      if (selectedId && groups.has(selectedId)) {
        const prev = groups.get(selectedId);
        prev.classList.remove('is-selected');
        prev.setAttribute('aria-pressed', 'false');
      }
      selectedId = id;
      const g = groups.get(id);
      if (!g) return;
      g.classList.add('is-selected');
      g.setAttribute('aria-pressed', 'true');
      const reg = REGION_MAP[id];
      if (!opts.silent && typeof options.onSelect === 'function' && reg) {
        options.onSelect({ ...reg });
      }
    }

    /**
     * 在臉部圖上渲染病歷標記與簡短文字膠囊（例如 R 20U、拆線）
     * @param {Record<string, {count: number, tag?: string, side?: string}>} infoByRegion
     */
    function setRecords(infoByRegion = {}) {
      badgesLayer.innerHTML = '';
      groups.forEach((g, id) => {
        const info = infoByRegion[id];
        const count = info ? (typeof info === 'number' ? info : info.count || 0) : 0;
        g.classList.toggle('has-record', count > 0);
        if (count > 0) {
          g.setAttribute('data-record-count', String(count));
          const reg = REGION_MAP[id];
          if (reg) {
            const tagText = (info && info.tag) ? String(info.tag).slice(0, 10) : `${count}`;
            const side = (info && info.side) || reg.side;
            const sidePrefix = side === 'right' ? 'R ' : side === 'left' ? 'L ' : '';
            const fullText = tagText.startsWith('R ') || tagText.startsWith('L ') ? tagText : `${sidePrefix}${tagText}`;
            const pillW = Math.max(32, fullText.length * 8 + 12);
            const pillG = el('g', {
              class: `face-tag-pill face-tag-pill--${side}`,
              'data-region': id,
              'pointer-events': 'none'
            }, badgesLayer);
            el('rect', {
              x: reg.cx - pillW / 2,
              y: reg.cy - 10,
              width: pillW,
              height: 20,
              rx: 10
            }, pillG);
            el('text', {
              x: reg.cx,
              y: reg.cy + 4,
              'text-anchor': 'middle'
            }, pillG).textContent = fullText;
          }
        } else {
          g.removeAttribute('data-record-count');
        }
      });
    }

    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.face-region');
      if (!g) return;
      const regId = g.dataset.region;
      if (multiSelect) {
        toggleRegionSelection(regId);
      } else {
        select(regId);
      }
    });
    svg.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = e.target.closest('.face-region');
      if (g) {
        e.preventDefault();
        const regId = g.dataset.region;
        if (multiSelect) {
          toggleRegionSelection(regId);
        } else {
          select(regId);
        }
      }
    });
    svg.addEventListener('pointerover', (e) => {
      const g = e.target.closest('.face-region');
      if (g && REGION_MAP[g.dataset.region]) {
        const reg = REGION_MAP[g.dataset.region];
        const sideTag = reg.side === 'right' ? '[R] ' : reg.side === 'left' ? '[L] ' : '';
        hoverBar.textContent = sideTag + (isEn ? reg.nameEn : reg.nameZh);
      }
    });
    svg.addEventListener('pointerout', (e) => {
      if (e.target.closest('.face-region')) {
        hoverBar.textContent = '';
      }
    });

    return {
      svg,
      select,
      setRecords,
      toggleRegionSelection,
      getSelectedRegions,
      clearSelection,
      setMirror,
      regions: activeRegions.map(r => r.id)
    };
  }

  /**
   * 推斷臉部病歷所屬之模式（舊資料相容規則 H）
   * @param {object} record
   * @returns {'aesthetic'|'surgical'}
   */
  function resolveFaceMode(record) {
    if (!record) return 'aesthetic';
    if (record.faceMode === 'aesthetic' || record.faceMode === 'surgical') {
      return record.faceMode;
    }
    if (String(record.faceRegionId || '').startsWith('face-surg-')) {
      return 'surgical';
    }
    return 'aesthetic';
  }

  global.FaceMap = {
    render,
    resolveFaceMode,
    REGIONS,
    SURGICAL_REGIONS,
    REGION_MAP
  };
})(typeof window !== 'undefined' ? window : this);
