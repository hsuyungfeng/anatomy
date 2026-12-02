/**
 * TcmCharts - 純原生 SVG 中醫視覺化圖表引擎
 * 1. 王琦 CCMQ 9 體質雷達圖（含初複診疊圖）
 * 2. 台灣 BCQ 3 軸條狀儀
 * 3. 陰陽耗能 / 儲能雙軌平衡儀
 * 4. 五行五大部門生剋互動拓樸圖
 */
(function (global) {
  'use strict';

  const CCMQ_LABELS = ['平和', '氣虛', '陽虛', '陰虛', '痰濕', '濕熱', '血瘀', '氣鬱', '特稟'];
  const ELEMENTS = [
    { id: 'wood', label: '木(肝)', x: 130, y: 30, color: '#22c55e' },
    { id: 'fire', label: '火(心)', x: 225, y: 98, color: '#ef4444' },
    { id: 'earth', label: '土(脾)', x: 188, y: 205, color: '#eab308' },
    { id: 'metal', label: '金(肺)', x: 72, y: 205, color: '#64748b' },
    { id: 'water', label: '水(腎)', x: 35, y: 98, color: '#3b82f6' }
  ];

  const RESTRICT_PAIRS = new Set(['wood->earth', 'earth->water', 'water->fire', 'fire->metal', 'metal->wood']);

  const TcmCharts = {
    selectedElement: null,

    renderCcmqRadar(container, scores = [70, 45, 30, 35, 40, 25, 30, 55, 20]) {
      if (!container) return;
      const cx = 130, cy = 130, r = 90;
      const points = scores.map((val, idx) => {
        const angle = (Math.PI * 2 * idx) / 9 - Math.PI / 2;
        const dist = (Math.max(0, Math.min(100, val)) / 100) * r;
        return `${(cx + dist * Math.cos(angle)).toFixed(1)},${(cy + dist * Math.sin(angle)).toFixed(1)}`;
      }).join(' ');

      const labels = CCMQ_LABELS.map((lbl, idx) => {
        const angle = (Math.PI * 2 * idx) / 9 - Math.PI / 2;
        const lx = (cx + (r + 20) * Math.cos(angle)).toFixed(1);
        const ly = (cy + (r + 20) * Math.sin(angle)).toFixed(1);
        return `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="10" fill="#334155">${lbl}</text>`;
      }).join('');

      container.innerHTML = `
        <svg id="tcm-ccmq-radar-svg" viewBox="0 0 260 260" class="tcm-svg-diagram" role="img" aria-label="CCMQ 9 體質雷達圖">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#cbd5e1" />
          <circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="none" stroke="#e2e8f0" stroke-dasharray="3 3" />
          <polygon points="${points}" fill="rgba(15, 118, 110, 0.25)" stroke="#0f766e" stroke-width="2" />
          ${labels}
        </svg>
      `;
    },

    renderBcqBars(container, bcq = { yangDef: 35, yinDef: 42, phlegmStasis: 48 }) {
      if (!container) return;
      const rows = [
        { label: '陽虛軸', val: bcq.yangDef, y: 20, color: '#3b82f6' },
        { label: '陰虛軸', val: bcq.yinDef, y: 55, color: '#ef4444' },
        { label: '痰瘀軸', val: bcq.phlegmStasis, y: 90, color: '#eab308' }
      ];
      container.innerHTML = `
        <svg id="tcm-bcq-bars-svg" viewBox="0 0 260 130" class="tcm-svg-diagram" role="img" aria-label="台灣 BCQ 三軸儀表">
          ${rows.map(r => `
            <text x="10" y="${r.y + 14}" font-size="11" fill="#334155">${r.label}</text>
            <rect x="65" y="${r.y}" width="160" height="18" rx="4" fill="#e2e8f0" />
            <rect x="65" y="${r.y}" width="${Math.min(160, (r.val / 100) * 160)}" height="18" rx="4" fill="${r.color}" />
          `).join('')}
        </svg>
      `;
    },

    renderYinYangBalance(container, yang = 55, yin = 45) {
      if (!container) return;
      container.innerHTML = `
        <svg id="tcm-yinyang-balance-svg" viewBox="0 0 260 70" class="tcm-svg-diagram" role="img" aria-label="陰陽耗能與儲能平衡儀">
          <text x="10" y="20" font-size="11" fill="#b45309">陽 (動能代謝 ${yang}%)</text>
          <text x="145" y="20" font-size="11" fill="#1d4ed8">陰 (修復儲能 ${yin}%)</text>
          <rect x="10" y="30" width="${yang * 2.4}" height="18" fill="#f59e0b" rx="3" />
          <rect x="${10 + yang * 2.4}" y="30" width="${yin * 2.4}" height="18" fill="#3b82f6" rx="3" />
        </svg>
      `;
    },

    renderFiveElements(container) {
      if (!container) return;
      this.selectedElement = null;
      container.innerHTML = `
        <svg id="tcm-five-elements-svg" viewBox="0 0 260 240" class="tcm-svg-diagram" role="img" aria-label="五行五大部門生剋拓樸圖">
          <g id="tcm-five-elements-arrows"></g>
          ${ELEMENTS.map(el => `
            <g class="tcm-element-node" data-element="${el.id}" style="cursor:pointer">
              <circle cx="${el.x}" cy="${el.y}" r="22" fill="${el.color}" opacity="0.88" />
              <text x="${el.x}" y="${el.y + 4}" text-anchor="middle" font-size="11" fill="#ffffff" pointer-events="none">${el.label}</text>
            </g>
          `).join('')}
        </svg>
      `;

      container.querySelectorAll('.tcm-element-node').forEach((node) => {
        node.addEventListener('click', () => {
          const id = node.getAttribute('data-element');
          if (!this.selectedElement) {
            this.selectedElement = id;
            return;
          }
          if (this.selectedElement === id) {
            this.selectedElement = null;
            return;
          }
          const fromEl = ELEMENTS.find(e => e.id === this.selectedElement);
          const toEl = ELEMENTS.find(e => e.id === id);
          const relation = RESTRICT_PAIRS.has(`${fromEl.id}->${toEl.id}`) ? 'restrict' : 'generate';
          const arrows = container.querySelector('#tcm-five-elements-arrows');
          if (arrows && fromEl && toEl) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('class', 'tcm-element-arrow');
            line.setAttribute('data-relation', relation);
            line.setAttribute('x1', fromEl.x);
            line.setAttribute('y1', fromEl.y);
            line.setAttribute('x2', toEl.x);
            line.setAttribute('y2', toEl.y);
            line.setAttribute('stroke', relation === 'restrict' ? '#dc2626' : '#16a34a');
            line.setAttribute('stroke-width', '3');
            arrows.appendChild(line);
          }
          this.selectedElement = null;
        });
      });
    }
  };

  global.TcmCharts = TcmCharts;
})(typeof window !== 'undefined' ? window : globalThis);
