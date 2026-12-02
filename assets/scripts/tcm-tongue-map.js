/**
 * TcmTongueMap - 中醫舌診互動 SVG 圖譜與初複診照片對比器
 */
(function (global) {
  'use strict';

  const ISO_FEATURES = [
    { code: 'TNG-C-PALE', zh: '淡白舌' },
    { code: 'TNG-C-RED', zh: '紅舌' },
    { code: 'TNG-C-PURPLE', zh: '紫暗舌' },
    { code: 'TNG-C-YELLOW-GREASY', zh: '黃膩苔' },
    { code: 'TNG-C-WHITE-THIN', zh: '薄白苔' },
    { code: 'TNG-S-TEETH-MARKS', zh: '齒痕舌' },
    { code: 'TNG-S-CRACKED', zh: '裂紋舌' },
    { code: 'TNG-V-ENGORGED', zh: '舌下絡脈怒張' }
  ];

  const TcmTongueMap = {
    selectedZone: null,
    selectedFeatures: new Set(),

    render(container, options = {}) {
      if (!container) return;
      const esc = typeof global.escapeHtml === 'function' ? global.escapeHtml : (s) => String(s || '');
      const caseGroupId = esc(options.caseGroupId || '');

      container.innerHTML = `
        <div class="tcm-tongue-layout">
          <div class="tcm-tongue-svg-wrap">
            <svg id="tcm-tongue-svg" viewBox="0 0 260 320" class="tcm-svg-diagram" role="img" aria-label="中醫舌診互動分區圖">
              <path d="M130,20 C195,20 225,90 220,185 C215,260 175,300 130,300 C85,300 45,260 40,185 C35,90 65,20 130,20 Z" fill="#f8b4b4" stroke="#b91c1c" stroke-width="2"/>
              <path class="tcm-tongue-zone" data-zone="tongue-root" d="M68,40 Q130,26 192,40 L180,95 Q130,85 80,95 Z" fill="rgba(255,255,255,0.25)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone" data-zone="tongue-side-left" d="M44,105 L78,100 L76,225 L48,215 Z" fill="rgba(255,255,255,0.2)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone" data-zone="tongue-side-right" d="M216,105 L182,100 L184,225 L212,215 Z" fill="rgba(255,255,255,0.2)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone" data-zone="tongue-center" d="M80,100 L180,100 L182,225 L78,225 Z" fill="rgba(255,255,255,0.35)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone" data-zone="tongue-tip" d="M78,228 L182,228 C170,278 150,296 130,296 C110,296 90,278 78,228 Z" fill="rgba(255,255,255,0.25)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <text x="130" y="68" text-anchor="middle" font-size="11" fill="#7f1d1d" pointer-events="none">舌根 (腎)</text>
              <text x="130" y="165" text-anchor="middle" font-size="12" fill="#7f1d1d" pointer-events="none">舌中 (脾胃)</text>
              <text x="130" y="262" text-anchor="middle" font-size="11" fill="#7f1d1d" pointer-events="none">舌尖 (心肺)</text>
            </svg>
          </div>
          <div class="tcm-tongue-controls">
            <div class="tcm-field-row">
              <label for="tcm-case-group-input">匿名跨訪次碼 (caseGroupId)：</label>
              <input id="tcm-case-group-input" type="text" maxlength="64" pattern="[A-Za-z0-9_-]{1,64}" value="${caseGroupId}" placeholder="例如 GRP-001" />
            </div>
            <div id="tcm-tongue-iso-panel" class="tcm-iso-panel" hidden>
              <h4>ISO 23961-1 舌象特徵（<span id="tcm-selected-zone-label"></span>）</h4>
              <div class="tcm-chip-grid">
                ${ISO_FEATURES.map(f => `<button type="button" class="tcm-chip" data-iso-code="${f.code}">${esc(f.zh)}</button>`).join('')}
              </div>
              <button type="button" id="tcm-tongue-save-btn" class="tcm-primary-btn">儲存舌診紀錄</button>
            </div>
            <div id="tcm-tongue-compare-box" class="tcm-compare-box">
              <h4>初診 / 複診舌象對比（Zero-PHI IndexedDB）</h4>
              <input id="tcm-tongue-photo-input" type="file" accept="image/*" />
              <div id="tcm-degraded-banner" class="tcm-warning-banner" hidden>IndexedDB 不可用，已降級為當次記憶體預覽（重整後將遺失）。</div>
              <input id="tcm-compare-slider" type="range" min="0" max="100" value="50" aria-label="初複診對比滑桿" />
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('.tcm-tongue-zone').forEach((el) => {
        el.addEventListener('click', () => {
          this.selectedZone = el.getAttribute('data-zone');
          const panel = container.querySelector('#tcm-tongue-iso-panel');
          const label = container.querySelector('#tcm-selected-zone-label');
          if (panel) panel.hidden = false;
          if (label) label.textContent = this.selectedZone;
        });
      });

      container.querySelectorAll('#tcm-tongue-iso-panel .tcm-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-iso-code');
          if (this.selectedFeatures.has(code)) {
            this.selectedFeatures.delete(code);
            btn.classList.remove('active');
          } else {
            this.selectedFeatures.add(code);
            btn.classList.add('active');
          }
        });
      });

      const saveBtn = container.querySelector('#tcm-tongue-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (typeof options.onSave === 'function') {
            const rawGroup = (container.querySelector('#tcm-case-group-input') || {}).value || '';
            const safeGroup = /^[A-Za-z0-9_-]{1,64}$/.test(rawGroup) ? rawGroup : '';
            options.onSave({
              zone: this.selectedZone || 'tongue-center',
              features: Array.from(this.selectedFeatures),
              caseGroupId: safeGroup
            });
          }
        });
      }
    }
  };

  global.TcmTongueMap = TcmTongueMap;
})(typeof window !== 'undefined' ? window : globalThis);
