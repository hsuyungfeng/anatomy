/* ================================================
   臨床整合與衛教模式模組 (Clinical Tools & Education Mode)
   - 多個案（Encounter）切換與新建（Zero PHI）
   - 一鍵複製 HIS / SOAP 摘要
   - 解剖圖帶標註與畫筆匯出 PNG
   - DoctorConsultation 雙向對接橋接
   - 衛教教學模式、解剖圖例卡與臨時畫筆層
   ================================================ */

defineAppMethods({
  /**
   * 初始化臨床工具、多個案管理、衛教模式與 DoctorConsultation 橋接
   */
  initClinicalAndEducationFeatures() {
    this.appMode = 'clinical';
    this.lastEducationStructure = null;

    // 1. 衛教畫筆層（主圖 + 中央放大講解視窗）
    if (typeof EducationMode !== 'undefined') {
      this.educationDrawer = new EducationMode.EducationDrawingLayer(document.getElementById('image-viewer'), 'education-draw-canvas');
      const modalStage = document.getElementById('edu-modal-stage');
      if (modalStage) {
        this.eduModalDrawer = new EducationMode.EducationDrawingLayer(modalStage, 'edu-modal-draw-canvas');
        this.eduModalDrawer.setEnabled(true);
      }
    }

    // 1b. 中央放大衛教視窗控制項
    const eduModal = document.getElementById('education-modal');
    const eduModalClose = document.getElementById('edu-modal-close');
    if (eduModalClose && eduModal) {
      eduModalClose.addEventListener('click', () => {
        if (typeof eduModal.close === 'function') eduModal.close();
        else eduModal.removeAttribute('open');
      });
    }
    if (eduModal) {
      // 點擊背景遮罩自動關閉（Light Dismiss）
      eduModal.addEventListener('click', (e) => {
        if (e.target === eduModal) {
          if (typeof eduModal.close === 'function') eduModal.close();
          else eduModal.removeAttribute('open');
        }
      });
    }
    const eduModalClear = document.getElementById('edu-modal-clear');
    if (eduModalClear) {
      eduModalClear.addEventListener('click', () => {
        if (this.eduModalDrawer) this.eduModalDrawer.clear();
      });
    }
    document.querySelectorAll('.modal-color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.modal-color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        if (this.eduModalDrawer && dot.dataset.color) {
          this.eduModalDrawer.setColor(dot.dataset.color);
        }
      });
    });
    const eduModalExport = document.getElementById('edu-modal-export');
    if (eduModalExport) {
      eduModalExport.addEventListener('click', async () => {
        if (typeof ClinicalBridge === 'undefined') return;
        const svgEl = document.querySelector('#edu-modal-svg-host svg');
        const overlayCanvas = document.getElementById('edu-modal-draw-canvas');
        const dataUrl = svgEl ? await ClinicalBridge.svgToPngDataUrl(svgEl, { overlayCanvas }) : null;
        if (!dataUrl) {
          showNotification(window.I18N ? window.I18N.t('notify.exportPngFailed') : '圖片匯出失敗', 'error');
          return;
        }
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `education-${this.currentSystemId || 'anatomy'}-${new Date().toISOString().slice(0, 10)}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showNotification(window.I18N ? window.I18N.t('notify.exportPngSuccess') : '已匯出衛教圖片', 'success');
      });
    }

    // 2. 病歷模式 / 衛教模式切換
    const modeToggle = document.getElementById('app-mode-toggle');
    if (modeToggle) {
      modeToggle.querySelectorAll('button[data-mode]').forEach(btn => {
        btn.addEventListener('click', () => this.setAppMode(btn.dataset.mode));
      });
    }

    // 3. 衛教畫筆按鈕
    const drawToggleBtn = document.getElementById('edu-draw-toggle');
    if (drawToggleBtn) {
      drawToggleBtn.addEventListener('click', () => {
        if (!this.educationDrawer) return;
        const next = !this.educationDrawer.enabled;
        this.educationDrawer.setEnabled(next);
        drawToggleBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        drawToggleBtn.classList.toggle('btn--primary', next);
        if (next) {
          showNotification(window.I18N ? window.I18N.t('edu.drawHint') : '畫筆模式已開啟：可直接在圖上圈選講解', 'info');
        }
      });
    }

    const drawClearBtn = document.getElementById('edu-draw-clear');
    if (drawClearBtn) {
      drawClearBtn.addEventListener('click', () => {
        if (this.educationDrawer) this.educationDrawer.clear();
      });
    }

    document.querySelectorAll('.draw-color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.draw-color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        if (this.educationDrawer && dot.dataset.color) {
          this.educationDrawer.setColor(dot.dataset.color);
        }
      });
    });

    // 4. 多個案切換與新建
    const encSelect = document.getElementById('encounter-select');
    if (encSelect) {
      encSelect.addEventListener('change', (e) => this.handleEncounterSwitch(e.target.value));
    }
    const newEncBtn = document.getElementById('new-encounter-btn');
    if (newEncBtn) {
      newEncBtn.addEventListener('click', () => this.handleNewEncounter());
    }
    this.refreshEncounterSelector();

    // 5. 一鍵複製 HIS/SOAP、匯出圖片、回傳至看診與 Popover 次要選單
    const copySoapBtn = document.getElementById('copy-soap-btn');
    if (copySoapBtn) {
      copySoapBtn.addEventListener('click', () => this.copyClinicalSoap());
    }
    const exportPngBtn = document.getElementById('export-png-btn');
    if (exportPngBtn) {
      exportPngBtn.addEventListener('click', () => this.exportDiagramPng());
    }
    const sendHostBtn = document.getElementById('send-to-host-btn');
    if (sendHostBtn) {
      sendHostBtn.addEventListener('click', () => this.sendToConsultationHost());
    }

    // Popover 選單點擊項目後自動收合；不支援原生 Popover 的舊瀏覽器使用輕量 class fallback
    const morePopover = document.getElementById('more-actions-popover');
    const moreBtn = document.getElementById('more-actions-btn');
    if (morePopover) {
      if (!Object.hasOwn(HTMLElement.prototype, 'popover') && moreBtn) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          morePopover.classList.toggle(':popover-open');
        });
        document.addEventListener('click', (e) => {
          if (!morePopover.contains(e.target) && e.target !== moreBtn) {
            morePopover.classList.remove(':popover-open');
          }
        });
      }
      morePopover.addEventListener('click', (e) => {
        if (e.target.closest('button')) {
          if (typeof morePopover.hidePopover === 'function') {
            try { morePopover.hidePopover(); } catch (err) { /* ignore */ }
          } else {
            morePopover.classList.remove(':popover-open');
          }
        }
      });
    }

    // 6. DoctorConsultation 橋接初始化
    if (typeof ClinicalBridge !== 'undefined' && ClinicalBridge.DoctorConsultationBridge) {
      this.consultationBridge = new ClinicalBridge.DoctorConsultationBridge(this);
      this.consultationBridge.init();
    }
  },

  /**
   * 切換應用模式：'clinical'（病歷）或 'education'（衛教教學）
   * @param {'clinical'|'education'} mode
   */
  setAppMode(mode) {
    if (mode !== 'clinical' && mode !== 'education') return;
    this.appMode = mode;

    const modeToggle = document.getElementById('app-mode-toggle');
    if (modeToggle) {
      modeToggle.querySelectorAll('button[data-mode]').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.mode === mode ? 'true' : 'false');
      });
    }

    const eduPanel = document.getElementById('education-panel');
    const listPanel = document.getElementById('record-list');
    const statsPanel = document.getElementById('statistics-panel');
    const recordTabs = document.querySelector('.record-tabs');
    const encounterBar = document.getElementById('encounter-bar');

    if (mode === 'education') {
      if (eduPanel) eduPanel.hidden = false;
      if (listPanel) listPanel.classList.remove('record-panel--active');
      if (statsPanel) statsPanel.classList.remove('record-panel--active');
      if (recordTabs) recordTabs.hidden = true;
      if (encounterBar) encounterBar.hidden = true;
      this.renderEducationOverview();
    } else {
      if (eduPanel) eduPanel.hidden = true;
      if (recordTabs) recordTabs.hidden = false;
      if (encounterBar) encounterBar.hidden = false;
      if (listPanel) listPanel.classList.add('record-panel--active');
      // 離開衛教模式自動關閉畫筆以防干擾點擊
      if (this.educationDrawer && this.educationDrawer.enabled) {
        this.educationDrawer.setEnabled(false);
        const drawToggleBtn = document.getElementById('edu-draw-toggle');
        if (drawToggleBtn) {
          drawToggleBtn.setAttribute('aria-pressed', 'false');
          drawToggleBtn.classList.remove('btn--primary');
        }
      }
    }
  },

  /**
   * 渲染衛教面板的系統圖例與預設引導
   */
  renderEducationOverview() {
    if (typeof EducationMode === 'undefined') return;
    const isEn = window.I18N && window.I18N.lang() === 'en';
    const normSys = this.currentSystemId === 'primary_teeth' ? 'teeth' : (this.currentSystemId || 'teeth');

    const schematicEl = document.getElementById('education-schematic');
    if (schematicEl) {
      schematicEl.innerHTML = EducationMode.buildSchematicSvg(normSys, isEn);
    }

    if (this.lastEducationStructure && this.lastEducationStructure.system === normSys) {
      this.showEducationDetail(normSys, this.lastEducationStructure.info);
      return;
    }

    const cardBody = document.getElementById('education-card-body');
    if (cardBody) {
      const hint = window.I18N ? window.I18N.t('edu.clickHint') : '點選圖上任何結構，查看白話解剖解說、常見問題與就醫警訊';
      cardBody.innerHTML = `<p class="edu-empty-hint">${escapeHtml(hint)}</p>`;
    }
  },

  /**
   * 顯示指定結構的衛教解說卡片
   * @param {string} systemId
   * @param {object} structureInfo
   */
  showEducationDetail(systemId, structureInfo) {
    if (typeof EducationMode === 'undefined' || !structureInfo) return;
    const normSys = systemId === 'primary_teeth' ? 'teeth' : systemId;
    this.lastEducationStructure = { system: normSys, info: structureInfo };

    const isEn = window.I18N && window.I18N.lang() === 'en';
    const data = EducationMode.getEducationCardData(normSys, structureInfo, isEn);

    const schematicEl = document.getElementById('education-schematic');
    if (schematicEl) {
      schematicEl.innerHTML = EducationMode.buildSchematicSvg(normSys, isEn);
    }

    const cardBody = document.getElementById('education-card-body');
    if (!cardBody) return;

    const overviewLabel = window.I18N ? window.I18N.t('edu.anatomyDesc') : '結構說明';
    const issuesLabel = window.I18N ? window.I18N.t('edu.commonIssues') : '常見問題';
    const warnLabel = window.I18N ? window.I18N.t('edu.warningSigns') : '何時應就醫';

    cardBody.innerHTML = `
      <div class="edu-card">
        <div class="edu-card__header">
          <h4 class="edu-card__title">${escapeHtml(data.title)}</h4>
          ${data.subtitle ? `<span class="edu-card__badge">${escapeHtml(data.subtitle)}</span>` : ''}
        </div>
        <div class="edu-card__section">
          <div class="edu-card__label">📖 ${escapeHtml(overviewLabel)}</div>
          <p class="edu-card__text">${escapeHtml(data.overview)}</p>
        </div>
        <div class="edu-card__section">
          <div class="edu-card__label">🩺 ${escapeHtml(issuesLabel)}</div>
          <p class="edu-card__text">${escapeHtml(data.issues)}</p>
        </div>
        <div class="edu-card__section edu-card__section--warning">
          <div class="edu-card__label">⚠️ ${escapeHtml(warnLabel)}</div>
          <p class="edu-card__text">${escapeHtml(data.warning)}</p>
        </div>
      </div>
    `;

    const eduPanel = document.getElementById('education-panel');
    if (eduPanel) {
      eduPanel.scrollTop = 0;
    }

    // 同步開啟中央放大衛教視窗（大尺寸解剖圖 + 直接畫筆圈選講解）
    const eduModal = document.getElementById('education-modal');
    if (eduModal) {
      const titleEl = document.getElementById('edu-modal-title');
      const badgeEl = document.getElementById('edu-modal-badge');
      const svgHost = document.getElementById('edu-modal-svg-host');
      const infoEl = document.getElementById('edu-modal-info');

      if (titleEl) titleEl.textContent = data.title;
      if (badgeEl) {
        badgeEl.textContent = data.subtitle || '';
        badgeEl.hidden = !data.subtitle;
      }
      if (svgHost) {
        svgHost.innerHTML = EducationMode.buildSchematicSvg(normSys, isEn);
      }
      if (infoEl) {
        infoEl.innerHTML = `
          <div class="edu-card__section">
            <div class="edu-card__label">📖 ${escapeHtml(overviewLabel)}</div>
            <p class="edu-card__text">${escapeHtml(data.overview)}</p>
          </div>
          <div class="edu-card__section">
            <div class="edu-card__label">🩺 ${escapeHtml(issuesLabel)}</div>
            <p class="edu-card__text">${escapeHtml(data.issues)}</p>
          </div>
          <div class="edu-card__section edu-card__section--warning">
            <div class="edu-card__label">⚠️ ${escapeHtml(warnLabel)}</div>
            <p class="edu-card__text">${escapeHtml(data.warning)}</p>
          </div>
        `;
      }

      if (!eduModal.open) {
        if (typeof eduModal.showModal === 'function') {
          eduModal.showModal();
        } else {
          eduModal.setAttribute('open', '');
        }
      }

      // 開啟後重新校準畫布尺寸並清空舊筆跡，立即可以畫筆講解
      requestAnimationFrame(() => {
        if (this.eduModalDrawer) {
          this.eduModalDrawer.resize();
          this.eduModalDrawer.clear();
          this.eduModalDrawer.setEnabled(true);
        }
      });
    }
  },

  /**
   * 取得當前可見的 SVG 元素（供匯出圖片與截圖快照使用）
   * @returns {SVGSVGElement|null}
   */
  getCurrentSvgElement() {
    const container = typeof this.getCurrentSvgContainer === 'function' ? this.getCurrentSvgContainer() : null;
    return container ? container.querySelector('svg') : null;
  },

  /**
   * 刷新多個案下拉選單
   */
  refreshEncounterSelector() {
    const select = document.getElementById('encounter-select');
    if (!select || !this.recordManager) return;
    const list = this.recordManager.getEncounters();
    const cur = this.recordManager.getCurrentEncounterId();
    select.innerHTML = list.map(e =>
      `<option value="${escapeHtml(e.id)}"${e.id === cur ? ' selected' : ''}>${escapeHtml(e.label)}</option>`
    ).join('');
  },

  /**
   * 切換當前個案並同步刷新解剖圖標記、清單與統計
   * @param {string} encounterId
   */
  async handleEncounterSwitch(encounterId) {
    if (!this.recordManager) return;
    this.recordManager.setCurrentEncounter(encounterId);
    if (typeof this.refreshOdontogramRecords === 'function') this.refreshOdontogramRecords();
    if (typeof this.refreshEyeDiagramRecords === 'function') this.refreshEyeDiagramRecords();
    if (typeof this.refreshBodyMapRecords === 'function') this.refreshBodyMapRecords();
    if (typeof this.refreshFaceMapRecords === 'function') this.refreshFaceMapRecords();
    await this.loadAndDisplayRecords();
    if (this.recordStatistics) this.recordStatistics.updateDisplay();

    const list = this.recordManager.getEncounters();
    const found = list.find(e => e.id === encounterId);
    const label = found ? found.label : encounterId;
    showNotification(window.I18N ? window.I18N.t('notify.encounterSwitched', { label }) : `已切換至個案：${label}`, 'info');
  },

  /**
   * 建立新匿名看診個案（Zero PHI）
   */
  async handleNewEncounter() {
    if (!this.recordManager) return;
    const promptMsg = window.I18N ? window.I18N.t('encounter.newPrompt') : '輸入匿名個案標籤（例如：門診 #042）';
    const defaultNum = this.recordManager.getEncounters().length;
    const isEn = window.I18N && window.I18N.lang() === 'en';
    const suggested = isEn ? `Visit #${String(defaultNum).padStart(3, '0')}` : `門診 #${String(defaultNum).padStart(3, '0')}`;
    const label = window.prompt(promptMsg, suggested);
    if (!label || !label.trim()) return;

    const created = this.recordManager.createEncounter(label.trim());
    this.refreshEncounterSelector();
    await this.handleEncounterSwitch(created.id);
    showNotification(window.I18N ? window.I18N.t('notify.encounterCreated', { label: created.label }) : `已建立新個案：${created.label}`, 'success');
  },

  /**
   * 一鍵複製當前個案的 HIS / SOAP 摘要至剪貼簿（含無障礙 role="status" 狀態泡）
   */
  async copyClinicalSoap() {
    if (!this.recordManager || typeof ClinicalBridge === 'undefined') return;
    const soap = this.recordManager.generateSoapSummary();
    const summary = this.recordManager.generateClinicalSummary();
    const output = soap.text ? `${summary}\n\n${soap.text}` : summary;
    const btn = document.getElementById('copy-soap-btn');
    const tip = document.getElementById('copy-soap-status');

    const reportCopyState = (ok) => {
      if (!btn || !tip) return;
      clearTimeout(this._copyFeedbackTimer);
      btn.removeAttribute('data-copied');
      btn.removeAttribute('data-failed');
      let msg = ok
        ? (window.I18N ? window.I18N.t('copy.copied') : '已複製')
        : (window.I18N ? window.I18N.t('copy.failed') : '複製失敗');
      if (msg === this._lastCopyAnnouncement) msg += '\u00A0';
      this._lastCopyAnnouncement = msg;
      tip.textContent = '';
      void btn.offsetWidth;
      btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = ok ? 'fas fa-check' : 'fas fa-copy';
      }
      requestAnimationFrame(() => { tip.textContent = msg; });
      this._copyFeedbackTimer = setTimeout(() => {
        btn.removeAttribute('data-copied');
        btn.removeAttribute('data-failed');
        if (icon) icon.className = 'fas fa-copy';
        tip.textContent = '';
      }, 2000);
    };

    if (!output) {
      showNotification(window.I18N ? window.I18N.t('list.empty') : '暫無病例記錄', 'warning');
      return;
    }
    const ok = await ClinicalBridge.copyTextToClipboard(output);
    reportCopyState(ok);
    if (ok) {
      showNotification(window.I18N ? window.I18N.t('notify.copySoapSuccess') : '已複製 SOAP / HIS 摘要至剪貼簿', 'success');
    } else {
      showNotification(window.I18N ? window.I18N.t('notify.copyFailed') : '複製失敗', 'error');
    }
  },

  /**
   * 匯出當前解剖圖（含標記與衛教畫筆層）為 PNG 圖片
   */
  async exportDiagramPng() {
    if (typeof ClinicalBridge === 'undefined') return;
    const svgEl = this.getCurrentSvgElement();
    if (!svgEl) {
      showNotification(window.I18N ? window.I18N.t('notify.exportPngFailed') : '圖片匯出失敗', 'error');
      return;
    }
    const overlayCanvas = document.getElementById('education-draw-canvas');
    const dataUrl = await ClinicalBridge.svgToPngDataUrl(svgEl, { overlayCanvas });
    if (!dataUrl) {
      showNotification(window.I18N ? window.I18N.t('notify.exportPngFailed') : '圖片匯出失敗', 'error');
      return;
    }
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = dataUrl;
    a.download = `anatomy-${this.currentSystemId || 'diagram'}-${dateTag}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotification(window.I18N ? window.I18N.t('notify.exportPngSuccess') : '已匯出解剖標註圖片', 'success');
  },

  /**
   * 通知 DoctorConsultation Host 標註已變更
   */
  notifyHostChange() {
    if (this.consultationBridge && typeof this.consultationBridge.notifyChange === 'function') {
      this.consultationBridge.notifyChange();
    }
  },

  /**
   * 主動送出 ANATOMY_SAVE 給 DoctorConsultation Host
   */
  async sendToConsultationHost() {
    if (!this.consultationBridge) return;
    const sent = await this.consultationBridge.sendSavePayload();
    if (sent) {
      showNotification(window.I18N ? window.I18N.t('notify.sendToHostSuccess') : '已回傳病歷摘要至看診系統', 'success');
    }
  }
});
