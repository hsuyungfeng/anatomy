/**
 * TcmPulseMatrix - 中醫脈診左右寸關尺三部九候能量柱與 ISO 23961-2 / 22894 模組
 */
(function (global) {
  'use strict';

  const POSITIONS = [
    { id: 'left-cun', label: '左寸 (心)' },
    { id: 'left-guan', label: '左關 (肝膽)' },
    { id: 'left-chi', label: '左尺 (腎陰)' },
    { id: 'right-cun', label: '右寸 (肺)' },
    { id: 'right-guan', label: '右關 (脾胃)' },
    { id: 'right-chi', label: '右尺 (命門)' }
  ];

  const TcmPulseMatrix = {
    selectedPos: 'left-guan',
    energies: {
      'left-cun': 3, 'left-guan': 3, 'left-chi': 3,
      'right-cun': 3, 'right-guan': 3, 'right-chi': 3
    },
    iso22894Data: null,

    render(container, options = {}) {
      if (!container) return;
      const esc = typeof global.escapeHtml === 'function' ? global.escapeHtml : (s) => String(s || '');

      container.innerHTML = `
        <div id="tcm-pulse-matrix" class="tcm-pulse-layout">
          <div class="tcm-pulse-positions">
            ${POSITIONS.map(p => `
              <button type="button" class="tcm-pulse-pos-btn ${p.id === this.selectedPos ? 'active' : ''}" data-pulse-pos="${p.id}">
                <span>${esc(p.label)}</span>
                <span class="tcm-energy-bar" data-pos-bar="${p.id}">${'█'.repeat(this.energies[p.id])}</span>
              </button>
            `).join('')}
          </div>
          <div id="tcm-pulse-energy-controls" class="tcm-energy-controls">
            <span>能量強度 (1–5)：</span>
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="tcm-energy-btn" data-energy="${n}">${n}</button>`).join('')}
          </div>
          <div id="tcm-pulse-metaphor" class="tcm-metaphor-box">脈象平穩柔和，氣血節律正常（臨床輔助參考）。</div>
          <details id="tcm-pulse-iso-details" class="tcm-iso-details">
            <summary>進階：ISO 23961-2 八要素 / ISO 22894 脈診儀 JSON 匯入</summary>
            <textarea id="tcm-pulse-iso22894-input" rows="3" placeholder='{"standard":"ISO 22894:2020"}'></textarea>
            <button type="button" id="tcm-pulse-iso22894-import-btn">匯入脈診儀 JSON</button>
          </details>
          <button type="button" id="tcm-pulse-save-btn" class="tcm-primary-btn">儲存脈診紀錄</button>
        </div>
      `;

      const updateMetaphor = () => {
        const box = container.querySelector('#tcm-pulse-metaphor');
        if (!box) return;
        const lg = this.energies['left-guan'];
        const rc = this.energies['right-chi'];
        if (lg >= 5) {
          box.textContent = '左關能量偏高（弦脈傾向）：像拉緊的琴弦，常見於壓力或肝氣疏泄負荷較高（臨床輔助參考）。';
        } else if (rc <= 1) {
          box.textContent = '右尺能量偏低（沉脈傾向）：像能量潛藏在深處，提示溫煦儲備偏弱（臨床輔助參考）。';
        } else {
          box.textContent = '脈象平穩柔和，氣血節律正常（臨床輔助參考）。';
        }
      };

      container.querySelectorAll('[data-pulse-pos]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedPos = btn.getAttribute('data-pulse-pos');
          container.querySelectorAll('[data-pulse-pos]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });

      container.querySelectorAll('#tcm-pulse-energy-controls [data-energy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Number(btn.getAttribute('data-energy')) || 3;
          this.energies[this.selectedPos] = val;
          const bar = container.querySelector(`[data-pos-bar="${this.selectedPos}"]`);
          if (bar) bar.textContent = '█'.repeat(val);
          updateMetaphor();
        });
      });

      const importBtn = container.querySelector('#tcm-pulse-iso22894-import-btn');
      if (importBtn) {
        importBtn.addEventListener('click', () => {
          const raw = (container.querySelector('#tcm-pulse-iso22894-input') || {}).value || '';
          try {
            this.iso22894Data = JSON.parse(raw);
          } catch (_) {
            this.iso22894Data = null;
          }
        });
      }

      const saveBtn = container.querySelector('#tcm-pulse-save-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          if (typeof options.onSave === 'function') {
            options.onSave({
              energies: { ...this.energies },
              iso22894: this.iso22894Data
            });
          }
        });
      }
    }
  };

  global.TcmPulseMatrix = TcmPulseMatrix;
})(typeof window !== 'undefined' ? window : globalThis);
