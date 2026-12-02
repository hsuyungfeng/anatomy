/**
 * TcmPulseMatrix - 中醫脈診左右寸關尺三部九候能量柱（極簡直覺介面）
 */
(function (global) {
  'use strict';

  const POSITIONS = [
    { id: 'left-cun', label: '左寸 (心)' },
    { id: 'right-cun', label: '右寸 (肺)' },
    { id: 'left-guan', label: '左關 (肝膽)' },
    { id: 'right-guan', label: '右關 (脾胃)' },
    { id: 'left-chi', label: '左尺 (腎陰)' },
    { id: 'right-chi', label: '右尺 (命門)' }
  ];

  const DEPTHS = [
    { id: 'floating', label: '浮' },
    { id: 'middle', label: '中' },
    { id: 'deep', label: '沉' }
  ];

  const QUALITIES = ['平', '弦', '滑', '細', '數', '遲', '弱', '澀', '緊'];

  const TcmPulseMatrix = {
    selectedPos: 'left-guan',
    energies: {
      'left-cun': 3, 'left-guan': 3, 'left-chi': 3,
      'right-cun': 3, 'right-guan': 3, 'right-chi': 3
    },
    depths: {
      'left-cun': 'middle', 'left-guan': 'middle', 'left-chi': 'middle',
      'right-cun': 'middle', 'right-guan': 'middle', 'right-chi': 'middle'
    },
    qualities: {
      'left-cun': [], 'left-guan': [], 'left-chi': [],
      'right-cun': [], 'right-guan': [], 'right-chi': []
    },

    render(container, options = {}) {
      if (!container) return;
      const esc = typeof global.escapeHtml === 'function' ? global.escapeHtml : (s) => String(s || '');
      const curPosObj = POSITIONS.find(p => p.id === this.selectedPos) || POSITIONS[2];

      container.innerHTML = `
        <div id="tcm-pulse-matrix" class="tcm-pulse-layout">
          <div class="tcm-card">
            <h4>左右寸關尺（點選脈位）</h4>
            <div class="tcm-pulse-positions">
              ${POSITIONS.map(p => `
                <button type="button" class="tcm-pulse-pos-btn ${p.id === this.selectedPos ? 'active' : ''}" data-pulse-pos="${p.id}">
                  <span>${esc(p.label)}</span>
                  <span class="tcm-energy-bar" data-pos-bar="${p.id}">${'█'.repeat(this.energies[p.id])}</span>
                </button>
              `).join('')}
            </div>
          </div>
          <div class="tcm-card tcm-pulse-detail-col">
            <div class="tcm-section-header">
              <h4>目前脈位：<span id="tcm-pulse-active-label">${esc(curPosObj.label)}</span></h4>
            </div>
            <div id="tcm-pulse-energy-controls" class="tcm-energy-controls">
              <span>能量強度：</span>
              ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="tcm-energy-btn ${this.energies[this.selectedPos] === n ? 'active' : ''}" data-energy="${n}">${n}</button>`).join('')}
            </div>
            <div id="tcm-pulse-depth-controls" class="tcm-energy-controls">
              <span>脈位深度：</span>
              ${DEPTHS.map(d => `<button type="button" class="tcm-chip ${this.depths[this.selectedPos] === d.id ? 'active' : ''}" data-depth="${d.id}">${esc(d.label)}</button>`).join('')}
            </div>
            <div>
              <div class="tcm-group-title">常見脈象（可複選）</div>
              <div id="tcm-pulse-quality-controls" class="tcm-chip-grid">
                ${QUALITIES.map(q => `<button type="button" class="tcm-chip ${(this.qualities[this.selectedPos] || []).includes(q) ? 'active' : ''}" data-quality="${q}">${esc(q)}</button>`).join('')}
              </div>
            </div>
            <div id="tcm-pulse-metaphor" class="tcm-metaphor-box">脈象平穩柔和，氣血節律正常。</div>
            <div class="tcm-inquiry-actions">
              <button type="button" id="tcm-pulse-save-btn" class="tcm-primary-btn">儲存脈診紀錄</button>
            </div>
          </div>
        </div>
      `;

      const syncControls = () => {
        const curDepth = this.depths[this.selectedPos] || 'middle';
        const curQuals = this.qualities[this.selectedPos] || [];
        const curEnergy = this.energies[this.selectedPos] || 3;
        const posObj = POSITIONS.find(p => p.id === this.selectedPos);
        const lbl = container.querySelector('#tcm-pulse-active-label');
        if (lbl && posObj) lbl.textContent = posObj.label;

        container.querySelectorAll('#tcm-pulse-energy-controls [data-energy]').forEach(b => {
          b.classList.toggle('active', Number(b.getAttribute('data-energy')) === curEnergy);
        });
        container.querySelectorAll('[data-depth]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-depth') === curDepth);
        });
        container.querySelectorAll('[data-quality]').forEach(b => {
          b.classList.toggle('active', curQuals.includes(b.getAttribute('data-quality')));
        });
      };

      const updateMetaphor = () => {
        const box = container.querySelector('#tcm-pulse-metaphor');
        if (!box) return;
        const lg = this.energies['left-guan'];
        const rc = this.energies['right-chi'];
        if (lg >= 5 && rc <= 1) {
          box.textContent = '左關偏亢（弦緊）兼右尺沉弱：上層壓力緊繃、底層電池儲備不足。';
        } else if (lg >= 5) {
          box.textContent = '左關能量偏高（弦脈傾向）：像拉緊的琴弦，常見於壓力或肝氣疏泄負荷較高。';
        } else if (rc <= 1) {
          box.textContent = '右尺能量偏低（沉脈傾向）：像能量潛藏在深處，提示底層溫煦儲備偏弱。';
        } else {
          box.textContent = '脈象平穩柔和，氣血節律正常。';
        }
      };

      container.querySelectorAll('[data-pulse-pos]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedPos = btn.getAttribute('data-pulse-pos');
          container.querySelectorAll('[data-pulse-pos]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          syncControls();
        });
      });

      container.querySelectorAll('#tcm-pulse-energy-controls [data-energy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Number(btn.getAttribute('data-energy')) || 3;
          this.energies[this.selectedPos] = val;
          const bar = container.querySelector(`[data-pos-bar="${this.selectedPos}"]`);
          if (bar) bar.textContent = '█'.repeat(val);
          syncControls();
          updateMetaphor();
        });
      });

      container.querySelectorAll('[data-depth]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.depths[this.selectedPos] = btn.getAttribute('data-depth');
          syncControls();
        });
      });

      container.querySelectorAll('[data-quality]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = btn.getAttribute('data-quality');
          const list = this.qualities[this.selectedPos] || [];
          const idx = list.indexOf(q);
          if (idx >= 0) list.splice(idx, 1);
          else list.push(q);
          this.qualities[this.selectedPos] = list;
          syncControls();
        });
      });

      const saveBtn = container.querySelector('#tcm-pulse-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (typeof options.onSave === 'function') {
            options.onSave({
              energies: { ...this.energies },
              depths: { ...this.depths },
              qualities: { ...this.qualities }
            });
          }
        });
      }
    }
  };

  global.TcmPulseMatrix = TcmPulseMatrix;
})(typeof window !== 'undefined' ? window : globalThis);
