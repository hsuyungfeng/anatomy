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
        const groups = [
          {
            title: '寒熱與汗出',
            items: [
              { id: 'chills', label: '畏寒怕冷' },
              { id: 'cold_extremities', label: '手腳易冰冷' },
              { id: 'afternoon_heat', label: '午後潮熱' },
              { id: 'night_sweat', label: '夜間盜汗' },
              { id: 'spontaneous_sweat', label: '動則自汗' }
            ]
          },
          {
            title: '睡眠與神志',
            items: [
              { id: 'insomnia_onset', label: '晚上難入睡' },
              { id: 'light_sleep', label: '淺眠多夢' },
              { id: 'early_waking', label: '易早醒' },
              { id: 'afternoon_fatigue', label: '下午易疲倦' },
              { id: 'poor_focus', label: '健忘專注力降' }
            ]
          },
          {
            title: '飲食與腸胃',
            items: [
              { id: 'poor_appetite', label: '食慾不振' },
              { id: 'postprandial_bloating', label: '餐後腹脹' },
              { id: 'bitter_dry_mouth', label: '口苦口乾' },
              { id: 'acid_reflux', label: '胃酸逆流' },
              { id: 'sticky_stool', label: '大便黏膩不爽' },
              { id: 'constipation', label: '大便乾結難解' }
            ]
          },
          {
            title: '頭身與循環',
            items: [
              { id: 'heavy_head', label: '頭重昏沉' },
              { id: 'migraine', label: '偏頭痛' },
              { id: 'neck_stiffness', label: '肩頸僵緊' },
              { id: 'dry_eyes', label: '眼睛乾澀' },
              { id: 'chest_tightness', label: '胸悶脅脹' },
              { id: 'limb_edema', label: '下肢水腫' }
            ]
          },
          {
            title: '情緒與聞診',
            items: [
              { id: 'high_stress', label: '高壓緊繃' },
              { id: 'irritability', label: '易煩躁' },
              { id: 'frequent_sighing', label: '偶爾嘆氣' },
              { id: 'weak_voice', label: '語音中氣短弱' },
              { id: 'bad_breath', label: '口氣偏重' }
            ]
          },
          {
            title: '婦科與下焦',
            items: [
              { id: 'dysmenorrhea', label: '經期腹痛' },
              { id: 'pms_distension', label: '經前胸脹' },
              { id: 'nocturia', label: '夜尿頻多' },
              { id: 'lumbar_soreness', label: '腰膝痠軟' }
            ]
          }
        ];

        const chains = [
          {
            id: 'qi_stagnation_chain',
            title: '氣機鬱滯連鎖反應',
            desc: '下午易疲倦＋晚上難入睡＋偶爾嘆氣，提示壓力調控與氣機疏泄負荷偏高。',
            match: () => selected.has('afternoon_fatigue') && selected.has('insomnia_onset') && selected.has('frequent_sighing')
          },
          {
            id: 'spleen_dampness_chain',
            title: '脾虛濕困連鎖反應',
            desc: '餐後腹脹＋大便黏膩＋頭重昏沉／水腫，提示脾胃運化與水分代謝偏緩。',
            match: () => selected.has('postprandial_bloating') && selected.has('sticky_stool') && (selected.has('heavy_head') || selected.has('limb_edema'))
          },
          {
            id: 'yin_deficiency_chain',
            title: '陰虛陽亢連鎖反應',
            desc: '難入睡＋潮熱／盜汗＋口乾眼澀，提示夜間儲能修復不足、交感偏亢。',
            match: () => selected.has('insomnia_onset') && (selected.has('afternoon_heat') || selected.has('night_sweat')) && (selected.has('bitter_dry_mouth') || selected.has('dry_eyes'))
          },
          {
            id: 'kidney_yang_chain',
            title: '腎陽不足連鎖反應',
            desc: '畏寒怕冷＋手腳冰冷＋腰膝痠軟／夜尿，提示底層溫煦與能量儲備偏弱。',
            match: () => selected.has('chills') && selected.has('cold_extremities') && (selected.has('lumbar_soreness') || selected.has('nocturia'))
          }
        ];

        container.innerHTML = `
          <div id="tcm-inquiry-panel" class="tcm-inquiry-panel">
            <div class="tcm-section-header">
              <h4>聞診與精簡十問（點擊複選症狀）</h4>
              <span id="tcm-inquiry-count-badge" class="tcm-badge">已選 ${selected.size} 項</span>
            </div>
            <div class="tcm-inquiry-grid">
              ${groups.map(g => `
                <div class="tcm-inquiry-group">
                  <div class="tcm-group-title">${g.title}</div>
                  <div class="tcm-chip-grid">
                    ${g.items.map(s => `<button type="button" class="tcm-chip ${selected.has(s.id) ? 'active' : ''}" data-symptom="${s.id}">${s.label}</button>`).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
            <div id="tcm-symptom-chain-banner" class="tcm-chain-banner" hidden>
              <div id="tcm-symptom-chain-text"></div>
              <button type="button" id="tcm-symptom-chain-apply-btn" class="tcm-primary-btn">一鍵帶入證候紀錄</button>
            </div>
            <div class="tcm-inquiry-actions">
              <button type="button" id="tcm-inquiry-save-btn" class="tcm-primary-btn">儲存聞問紀錄</button>
              <button type="button" id="tcm-inquiry-reset-btn" class="tcm-ghost-btn">重選</button>
            </div>
          </div>
        `;
        let activeChains = [];
        const updateCount = () => {
          const badge = container.querySelector('#tcm-inquiry-count-badge');
          if (badge) badge.textContent = `已選 ${selected.size} 項`;
        };
        const checkChain = () => {
          const banner = container.querySelector('#tcm-symptom-chain-banner');
          const textEl = container.querySelector('#tcm-symptom-chain-text');
          if (!banner || !textEl) return;
          activeChains = chains.filter(c => c.match());
          if (activeChains.length > 0) {
            textEl.innerHTML = activeChains.map(c => `<div><strong>偵測到「${c.title}」</strong>：${c.desc}</div>`).join('');
            banner.hidden = false;
          } else {
            textEl.innerHTML = '';
            banner.hidden = true;
          }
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
            updateCount();
            checkChain();
          });
        });
        const resetBtn = container.querySelector('#tcm-inquiry-reset-btn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            selected.clear();
            container.querySelectorAll('[data-symptom]').forEach(b => b.classList.remove('active'));
            updateCount();
            checkChain();
          });
        }
        const applyBtn = container.querySelector('#tcm-symptom-chain-apply-btn');
        if (applyBtn) {
          applyBtn.addEventListener('click', () => {
            this.handleTcmSave('inquiry', {
              symptoms: Array.from(selected),
              chains: activeChains.map(c => c.id),
              chain: activeChains[0] ? activeChains[0].id : ''
            });
          });
        }
        const saveBtn = container.querySelector('#tcm-inquiry-save-btn');
        if (saveBtn) {
          saveBtn.addEventListener('click', () => {
            this.handleTcmSave('inquiry', {
              symptoms: Array.from(selected),
              chains: activeChains.map(c => c.id)
            });
          });
        }
        checkChain();
      },

      renderTcmConstitutionPanel(container) {
        container.innerHTML = `
          <div id="tcm-constitution-panel" class="tcm-constitution-panel">
            <div class="tcm-section-header">
              <h4>體質光譜與陰陽五行</h4>
              <button type="button" id="tcm-open-questionnaire-btn" class="tcm-primary-btn">開啟 CCMQ-30 / BCQ 問卷</button>
            </div>
            <div class="tcm-charts-grid">
              <div class="tcm-chart-card"><h4>王琦九種體質雷達圖</h4><div id="tcm-ccmq-radar-host"></div></div>
              <div class="tcm-chart-card"><h4>台灣 BCQ 三軸</h4><div id="tcm-bcq-bars-host"></div></div>
              <div class="tcm-chart-card"><h4>陰陽動能與儲能平衡</h4><div id="tcm-yinyang-host"></div></div>
              <div class="tcm-chart-card"><h4>五行互動（點選兩節點連線）</h4><div id="tcm-five-elements-host"></div></div>
            </div>
            <dialog id="tcm-questionnaire-modal" class="tcm-dialog" closedby="any" aria-labelledby="tcm-q-title">
              <div class="tcm-dialog-card">
                <div class="tcm-dialog-header">
                  <h4 id="tcm-q-title">CCMQ-30 / BCQ 體質快速問卷</h4>
                  <button type="button" id="tcm-questionnaire-close-btn" class="tcm-ghost-btn" aria-label="關閉問卷">✕</button>
                </div>
                <label>近期疲倦感 (1-5)：<input id="tcm-q-fatigue" type="range" min="1" max="5" value="3" /></label>
                <div class="tcm-dialog-actions">
                  <button type="button" id="tcm-questionnaire-submit-btn" class="tcm-primary-btn">套用並更新圖表</button>
                </div>
              </div>
            </dialog>
          </div>
        `;
        if (global.TcmCharts) {
          global.TcmCharts.renderCcmqRadar(container.querySelector('#tcm-ccmq-radar-host'));
          global.TcmCharts.renderBcqBars(container.querySelector('#tcm-bcq-bars-host'));
          global.TcmCharts.renderYinYangBalance(container.querySelector('#tcm-yinyang-host'));
          global.TcmCharts.renderFiveElements(container.querySelector('#tcm-five-elements-host'));
        }
        const openBtn = container.querySelector('#tcm-open-questionnaire-btn');
        const dialog = container.querySelector('#tcm-questionnaire-modal');
        const closeBtn = container.querySelector('#tcm-questionnaire-close-btn');
        const submitBtn = container.querySelector('#tcm-questionnaire-submit-btn');
        if (openBtn && dialog) {
          openBtn.addEventListener('click', () => {
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
          });
        }
        if (closeBtn && dialog) {
          closeBtn.addEventListener('click', () => {
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
          });
        }
        if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
          dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const rect = dialog.getBoundingClientRect();
            const isInside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
              rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
            if (!isInside && typeof dialog.close === 'function') dialog.close();
          });
        }
        if (submitBtn && dialog) {
          submitBtn.addEventListener('click', () => {
            const val = Number((container.querySelector('#tcm-q-fatigue') || {}).value || 3) * 18;
            if (global.TcmCharts) {
              global.TcmCharts.renderCcmqRadar(container.querySelector('#tcm-ccmq-radar-host'), [60, val, 30, 35, 40, 25, 30, 55, 20]);
            }
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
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
