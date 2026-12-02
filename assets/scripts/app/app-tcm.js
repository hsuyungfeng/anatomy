/**
 * app-tcm.js - 中醫系統 (TCM System) 應用層方法與頁籤接線
 * 僅透過 defineAppMethods 新增 tcm* / renderTcm* / handleTcm* / updateTcm* 方法
 */
(function (global) {
  'use strict';

  const TCM_MODES = ['tongue', 'pulse', 'inquiry', 'constitution', 'blueprint'];

  if (typeof global.defineAppMethods === 'function') {
    global.defineAppMethods({
      renderTcmSystem() {
        const mode = this.currentTcmMode || 'tongue';
        this.currentTcmMode = mode;

        const subTabs = document.getElementById('tcm-sub-tabs');
        const view = document.getElementById('tcm-system-view');
        if (subTabs) {
          subTabs.hidden = false;
          subTabs.classList.add('tcm-sub-tabs--visible');
        }
        if (view) view.hidden = false;

        this.updateTcmSubTabsUI(mode);

        const content = document.getElementById('tcm-panel-container');
        if (!content) return;

        if (mode === 'tongue' && global.TcmTongueMap) {
          global.TcmTongueMap.render(content, {
            onSave: (payload) => this.handleTcmSave('tongue', payload)
          });
        } else if (mode === 'pulse' && global.TcmPulseMatrix) {
          global.TcmPulseMatrix.render(content, {
            onSave: (payload) => this.handleTcmSave('pulse', payload)
          });
        } else if (mode === 'inquiry') {
          this.renderTcmInquiryPanel(content);
        } else if (mode === 'constitution') {
          this.renderTcmConstitutionPanel(content);
        } else if (mode === 'blueprint') {
          this.renderTcmBlueprintPanel(content);
        }
      },

      updateTcmSubTabsUI(activeMode) {
        document.querySelectorAll('#tcm-sub-tabs [data-tcm-mode]').forEach((btn) => {
          const isActive = btn.getAttribute('data-tcm-mode') === activeMode;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
      },

      handleTcmSubTabClick(mode) {
        if (!TCM_MODES.includes(mode)) return;
        this.currentTcmMode = mode;
        this.renderTcmSystem();
      },

      handleTcmSave(domain, payload) {
        if (!this.recordManager) return;
        const record = {
          annotationId: 'tcm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          system: 'tcm',
          tcmDomain: domain,
          encounterId: this.recordManager.currentEncounterId || 'default',
          caseGroupId: (payload && payload.caseGroupId) || '',
          timestamp: new Date().toISOString(),
          data: payload || {}
        };
        const all = this.recordManager.getAllAnnotationsRaw();
        all.push(record);
        this.recordManager.replaceAllAnnotations(all);
      },

      renderTcmInquiryPanel(container) {
        const selected = this.tcmSelectedSymptoms || new Set();
        this.tcmSelectedSymptoms = selected;
        const symptoms = [
          { id: 'afternoon_fatigue', label: '下午易疲倦' },
          { id: 'insomnia_onset', label: '晚上難入睡' },
          { id: 'frequent_sighing', label: '偶爾嘆氣' },
          { id: 'cold_extremities', label: '手腳易冰冷' }
        ];
        container.innerHTML = `
          <div id="tcm-inquiry-panel" class="tcm-inquiry-panel">
            <h4>聞診與精簡十問（點擊複選症狀）</h4>
            <div class="tcm-chip-grid">
              ${symptoms.map(s => `<button type="button" class="tcm-chip ${selected.has(s.id) ? 'active' : ''}" data-symptom="${s.id}">${s.label}</button>`).join('')}
            </div>
            <div id="tcm-symptom-chain-banner" class="tcm-warning-banner" hidden>
              <strong>偵測到「氣機鬱滯連鎖反應」</strong>：下午易疲倦＋晚上難入睡＋偶爾嘆氣，提示日間壓力調節負荷較高（臨床輔助參考）。
              <button type="button" id="tcm-symptom-chain-apply-btn" class="tcm-primary-btn">一鍵帶入證候紀錄</button>
            </div>
          </div>
        `;
        const checkChain = () => {
          const banner = container.querySelector('#tcm-symptom-chain-banner');
          if (!banner) return;
          const hit = selected.has('afternoon_fatigue') && selected.has('insomnia_onset') && selected.has('frequent_sighing');
          banner.hidden = !hit;
        };
        container.querySelectorAll('[data-symptom]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-symptom');
            if (selected.has(id)) {
              selected.delete(id);
              btn.classList.remove('active');
            } else {
              selected.add(id);
              btn.classList.add('active');
            }
            checkChain();
          });
        });
        const applyBtn = container.querySelector('#tcm-symptom-chain-apply-btn');
        if (applyBtn) {
          applyBtn.addEventListener('click', () => {
            this.handleTcmSave('inquiry', { symptoms: Array.from(selected), chain: 'qi_stagnation_chain' });
          });
        }
        checkChain();
      },

      renderTcmConstitutionPanel(container) {
        container.innerHTML = `
          <div id="tcm-constitution-panel" class="tcm-constitution-panel">
            <div id="tcm-constitution-disclaimer" class="tcm-warning-banner">
              ⚠️ 體質分數與圖表僅供「臨床衛教輔助參考」，實際診斷與治療方針請依執業中醫師專業判斷為準。
            </div>
            <div class="tcm-constitution-actions">
              <button type="button" id="tcm-open-questionnaire-btn" class="tcm-primary-btn">開啟 CCMQ-30 / BCQ 現場問卷</button>
            </div>
            <div class="tcm-charts-grid">
              <div id="tcm-ccmq-radar-host"></div>
              <div id="tcm-bcq-bars-host"></div>
              <div id="tcm-yinyang-host"></div>
              <div id="tcm-five-elements-host"></div>
            </div>
            <div id="tcm-questionnaire-modal" class="tcm-modal" hidden>
              <div class="tcm-modal-card">
                <h4>CCMQ-30 / BCQ 體質快速問卷</h4>
                <label>近期疲倦感 (1-5)：<input id="tcm-q-fatigue" type="range" min="1" max="5" value="3" /></label>
                <button type="button" id="tcm-questionnaire-submit-btn" class="tcm-primary-btn">計算並更新體質圖表</button>
              </div>
            </div>
          </div>
        `;
        if (global.TcmCharts) {
          global.TcmCharts.renderCcmqRadar(container.querySelector('#tcm-ccmq-radar-host'));
          global.TcmCharts.renderBcqBars(container.querySelector('#tcm-bcq-bars-host'));
          global.TcmCharts.renderYinYangBalance(container.querySelector('#tcm-yinyang-host'));
          global.TcmCharts.renderFiveElements(container.querySelector('#tcm-five-elements-host'));
        }
        const openBtn = container.querySelector('#tcm-open-questionnaire-btn');
        const modal = container.querySelector('#tcm-questionnaire-modal');
        const submitBtn = container.querySelector('#tcm-questionnaire-submit-btn');
        if (openBtn && modal) {
          openBtn.addEventListener('click', () => { modal.hidden = false; });
        }
        if (submitBtn && modal) {
          submitBtn.addEventListener('click', () => {
            const val = Number((container.querySelector('#tcm-q-fatigue') || {}).value || 3) * 18;
            if (global.TcmCharts) {
              global.TcmCharts.renderCcmqRadar(container.querySelector('#tcm-ccmq-radar-host'), [60, val, 30, 35, 40, 25, 30, 55, 20]);
            }
            modal.hidden = true;
          });
        }
      },

      renderTcmBlueprintPanel(container) {
        if (global.TcmTranslator && typeof global.TcmTranslator.renderBlueprint === 'function') {
          global.TcmTranslator.renderBlueprint(container);
        } else {
          container.innerHTML = '<div id="tcm-blueprint-panel"><p>健康藍圖面板載入失敗</p></div>';
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tcmTab = document.querySelector('.system-tab[data-system="tcm"]');
    const subTabs = document.getElementById('tcm-sub-tabs');
    const tcmView = document.getElementById('tcm-system-view');

    document.querySelectorAll('.system-tab[data-system]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const sys = tab.getAttribute('data-system');
        if (sys === 'tcm') {
          if (global.app) {
            global.app.currentTcmMode = global.app.currentTcmMode || 'tongue';
            if (typeof global.app.renderTcmSystem === 'function') {
              global.app.renderTcmSystem();
            }
          }
        } else {
          if (subTabs) {
            subTabs.hidden = true;
            subTabs.classList.remove('tcm-sub-tabs--visible');
          }
          if (tcmView) tcmView.hidden = true;
        }
      });
    });

    if (subTabs) {
      subTabs.querySelectorAll('[data-tcm-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-tcm-mode');
          if (global.app && typeof global.app.handleTcmSubTabClick === 'function') {
            global.app.handleTcmSubTabClick(mode);
          }
        });
      });
    }

    if (tcmTab && tcmTab.classList.contains('active') && global.app && typeof global.app.renderTcmSystem === 'function') {
      global.app.renderTcmSystem();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
