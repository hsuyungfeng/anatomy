/**
 * TcmTongueMap - 中醫舌診互動 SVG 分區圖譜（精簡醫師工作介面）
 */
(function (global) {
  'use strict';

  const ZONE_LABELS = {
    'tongue-root': '舌根（腎／下焦）',
    'tongue-center': '舌中（脾胃）',
    'tongue-tip': '舌尖（心肺）',
    'tongue-side-left': '左舌邊（肝膽）',
    'tongue-side-right': '右舌邊（肝膽）'
  };

  const FEATURE_GROUPS = [
    {
      title: '舌色',
      items: [
        { code: 'TNG-C-PALE', zh: '淡白舌' },
        { code: 'TNG-C-PALE-RED', zh: '淡紅舌' },
        { code: 'TNG-C-RED', zh: '紅舌' },
        { code: 'TNG-C-CRIMSON', zh: '絳舌' },
        { code: 'TNG-C-PURPLE', zh: '紫暗舌' }
      ]
    },
    {
      title: '舌形與絡脈',
      items: [
        { code: 'TNG-S-SWOLLEN', zh: '胖大舌' },
        { code: 'TNG-S-THIN', zh: '瘦薄舌' },
        { code: 'TNG-S-TEETH-MARKS', zh: '齒痕舌' },
        { code: 'TNG-S-CRACKED', zh: '裂紋舌' },
        { code: 'TNG-S-PETECHIA', zh: '瘀點瘀斑' },
        { code: 'TNG-V-ENGORGED', zh: '舌下絡脈怒張' }
      ]
    },
    {
      title: '舌苔',
      items: [
        { code: 'TNG-C-WHITE-THIN', zh: '薄白苔' },
        { code: 'TNG-C-WHITE-GREASY', zh: '白厚膩苔' },
        { code: 'TNG-C-YELLOW-THIN', zh: '薄黃苔' },
        { code: 'TNG-C-YELLOW-GREASY', zh: '黃膩苔' },
        { code: 'TNG-C-SCANTY', zh: '少苔／剝落' }
      ]
    }
  ];

  const TcmTongueMap = {
    selectedZone: 'tongue-center',
    selectedFeatures: new Set(),

    render(container, options = {}) {
      if (!container) return;
      const esc = typeof global.escapeHtml === 'function' ? global.escapeHtml : (s) => String(s || '');
      const activeZone = this.selectedZone || 'tongue-center';
      this.selectedZone = activeZone;

      container.innerHTML = `
        <div class="tcm-tongue-layout">
          <div class="tcm-card tcm-tongue-svg-wrap">
            <h4>點選舌象分區</h4>
            <svg id="tcm-tongue-svg" viewBox="0 0 260 320" class="tcm-svg-diagram" role="img" aria-label="中醫舌診互動分區圖">
              <path d="M130,20 C195,20 225,90 220,185 C215,260 175,300 130,300 C85,300 45,260 40,185 C35,90 65,20 130,20 Z" fill="#f8b4b4" stroke="#b91c1c" stroke-width="2"/>
              <path class="tcm-tongue-zone ${activeZone === 'tongue-root' ? 'is-selected' : ''}" data-zone="tongue-root" d="M68,40 Q130,26 192,40 L180,95 Q130,85 80,95 Z" fill="rgba(255,255,255,0.25)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone ${activeZone === 'tongue-side-left' ? 'is-selected' : ''}" data-zone="tongue-side-left" d="M44,105 L78,100 L76,225 L48,215 Z" fill="rgba(255,255,255,0.2)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone ${activeZone === 'tongue-side-right' ? 'is-selected' : ''}" data-zone="tongue-side-right" d="M216,105 L182,100 L184,225 L212,215 Z" fill="rgba(255,255,255,0.2)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone ${activeZone === 'tongue-center' ? 'is-selected' : ''}" data-zone="tongue-center" d="M80,100 L180,100 L182,225 L78,225 Z" fill="rgba(255,255,255,0.35)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <path class="tcm-tongue-zone ${activeZone === 'tongue-tip' ? 'is-selected' : ''}" data-zone="tongue-tip" d="M78,228 L182,228 C170,278 150,296 130,296 C110,296 90,278 78,228 Z" fill="rgba(255,255,255,0.25)" stroke="#991b1b" stroke-dasharray="3 2"/>
              <text x="130" y="68" text-anchor="middle" font-size="11" fill="#7f1d1d" pointer-events="none">舌根 (腎)</text>
              <text x="130" y="165" text-anchor="middle" font-size="12" fill="#7f1d1d" pointer-events="none">舌中 (脾胃)</text>
              <text x="130" y="262" text-anchor="middle" font-size="11" fill="#7f1d1d" pointer-events="none">舌尖 (心肺)</text>
            </svg>
          </div>
          <div class="tcm-card tcm-tongue-controls">
            <div id="tcm-tongue-iso-panel" class="tcm-iso-panel">
              <div class="tcm-section-header">
                <h4>舌象特徵：<span id="tcm-selected-zone-label">${esc(ZONE_LABELS[activeZone] || activeZone)}</span></h4>
                <span id="tcm-tongue-count-badge" class="tcm-badge">已選 ${this.selectedFeatures.size} 項</span>
              </div>
              ${FEATURE_GROUPS.map(g => `
                <div class="tcm-feature-group">
                  <div class="tcm-group-title">${esc(g.title)}</div>
                  <div class="tcm-chip-grid">
                    ${g.items.map(f => `<button type="button" class="tcm-chip ${this.selectedFeatures.has(f.code) ? 'active' : ''}" data-iso-code="${f.code}">${esc(f.zh)}</button>`).join('')}
                  </div>
                </div>
              `).join('')}
              <div class="tcm-inquiry-actions">
                <button type="button" id="tcm-tongue-save-btn" class="tcm-primary-btn">儲存舌診紀錄</button>
                <button type="button" id="tcm-tongue-reset-btn" class="tcm-ghost-btn">重選</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const updateBadge = () => {
        const badge = container.querySelector('#tcm-tongue-count-badge');
        if (badge) badge.textContent = `已選 ${this.selectedFeatures.size} 項`;
      };

      container.querySelectorAll('.tcm-tongue-zone').forEach((el) => {
        el.addEventListener('click', () => {
          this.selectedZone = el.getAttribute('data-zone');
          container.querySelectorAll('.tcm-tongue-zone').forEach(z => z.classList.remove('is-selected'));
          el.classList.add('is-selected');
          const panel = container.querySelector('#tcm-tongue-iso-panel');
          const label = container.querySelector('#tcm-selected-zone-label');
          if (panel) panel.hidden = false;
          if (label) label.textContent = ZONE_LABELS[this.selectedZone] || this.selectedZone;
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
          updateBadge();
        });
      });

      const resetBtn = container.querySelector('#tcm-tongue-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.selectedFeatures.clear();
          container.querySelectorAll('#tcm-tongue-iso-panel .tcm-chip').forEach(b => b.classList.remove('active'));
          updateBadge();
        });
      }

      const saveBtn = container.querySelector('#tcm-tongue-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (typeof options.onSave === 'function') {
            options.onSave({
              zone: this.selectedZone || 'tongue-center',
              features: Array.from(this.selectedFeatures)
            });
          }
        });
      }
    }
  };

  global.TcmTongueMap = TcmTongueMap;
})(typeof window !== 'undefined' ? window : globalThis);
