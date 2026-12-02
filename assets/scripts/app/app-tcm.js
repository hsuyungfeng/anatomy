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
          encounterId: this.currentEncounterId || 'enc-default',
          caseGroupId: (payload && payload.caseGroupId) || '',
          timestamp: new Date().toISOString(),
          data: payload || {}
        };
        const all = this.recordManager.getAllAnnotationsRaw();
        all.push(record);
        this.recordManager.replaceAllAnnotations(all);
      },

      renderTcmInquiryPanel(container) {
        container.innerHTML = '<div id="tcm-inquiry-panel"><p>聞問診面板（待 13-03 擴充）</p></div>';
      },

      renderTcmConstitutionPanel(container) {
        container.innerHTML = '<div id="tcm-constitution-panel"><p>體質雷達面板（待 13-03 擴充）</p></div>';
      },

      renderTcmBlueprintPanel(container) {
        container.innerHTML = '<div id="tcm-blueprint-panel"><p>健康藍圖面板（待 13-04 擴充）</p></div>';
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
