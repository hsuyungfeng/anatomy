/* ================================================
   臉部處置／醫美／小手術速記表單 (FaceProcedureForm)
   目標：5 秒完成簡短改變記錄＋醒目左右防呆＋可同步雙側
   ================================================ */

class FaceProcedureForm {
  constructor() {
    this.currentRegion = null;
    this.procedureTypes = [
      { id: 'injection', name: '注射微整', name_en: 'Injection', shortZh: '注射', shortEn: 'Inj' },
      { id: 'laser', name: '光電雷射', name_en: 'Laser/EBD', shortZh: '雷射', shortEn: 'Laser' },
      { id: 'thread', name: '埋線拉提', name_en: 'Thread Lift', shortZh: '埋線', shortEn: 'Thread' },
      { id: 'derm', name: '皮膚處置', name_en: 'Derm Proc', shortZh: '處置', shortEn: 'Derm' },
      { id: 'surgery', name: '小手術／傷口', name_en: 'Minor Surgery', shortZh: '手術', shortEn: 'Surg' },
      { id: 'other', name: '其他處置', name_en: 'Other', shortZh: '其他', shortEn: 'Other' }
    ];
    this.procUnits = {
      botox: 'U',
      filler: 'cc',
      laser: '發',
      thread: '條',
      derm: '次',
      surgery: '次',
      other: ''
    };
    this.currentLanguage = (typeof window !== 'undefined' && window.I18N && window.I18N.lang()) || 'zh';
  }

  generateFormHTML(region, options = {}) {
    this.currentLanguage = (typeof window !== 'undefined' && window.I18N && window.I18N.lang()) || 'zh';
    this.currentRegion = region;
    const isEn = this.currentLanguage === 'en';
    const regionName = (isEn && region.nameEn) ? region.nameEn : (region.nameZh || region.name || region.id);
    const side = region.side || 'mid';
    const isSurgical = (options && options.mode === 'surgical') || (region && region.id && region.id.startsWith('face-surg-'));
    const hasPair = !isSurgical && Boolean(region.pair);
    const defaultType = isSurgical ? 'surgery' : 'injection';

    const sideBannerText = side === 'right'
      ? (isEn ? 'Patient Right (R)' : '病患右側 (R)')
      : side === 'left'
      ? (isEn ? 'Patient Left (L)' : '病患左側 (L)')
      : (isEn ? 'Midline (Mid)' : '中線 (Mid)');

    return `
      <div class="face-procedure-form">
        <!-- 醒目左右側防呆列 -->
        <div class="face-side-safety face-side-safety--${escapeHtml(side)}">
          <div class="face-side-safety__main">
            <strong>${escapeHtml(regionName)}</strong>
            <span class="side-badge side-badge--${escapeHtml(side)}">${escapeHtml(sideBannerText)}</span>
          </div>
          ${hasPair ? `
            <label class="face-bilateral-toggle">
              <input type="checkbox" id="face-sync-bilateral">
              <span>${isEn ? '⇄ Apply to both sides (R+L)' : '⇄ 同步記錄雙側 (R+L)'}</span>
            </label>
          ` : ''}
        </div>

        <!-- 快捷範本 Chips（支援自訂新增與刪除） -->
        ${this.generatePresetsHTML()}

        <!-- 處置類別 -->
        <div class="operation-form__section">
          <label class="operation-form__label">
            ${isEn ? 'Procedure Type' : '處置類別'}
            <span class="required">*</span>
          </label>
          <div class="operation-type-grid">
            ${this.procedureTypes.map((type) => `
              <label class="operation-type-item">
                <input
                  type="radio"
                  name="face-proc-type"
                  value="${type.id}"
                  class="operation-type-input"
                  ${type.id === defaultType ? 'checked' : ''}
                >
                <span class="operation-type-label">
                  ${isEn ? type.name_en : type.name}
                </span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- 圖上短標記（例如 20U / 0.5cc / 拆線 / 冷凍） -->
        <div class="operation-form__section">
          <label class="operation-form__label" for="face-short-tag-input">
            ${isEn ? 'Short Diagram Tag (e.g., 20U, 0.5cc, Suture)' : '圖上短標記（選填，如 20U、0.5cc、拆線、冷凍）'}
          </label>
          <input
            type="text"
            id="face-short-tag-input"
            class="face-short-tag-input"
            maxlength="12"
            placeholder="${isEn ? 'Shown directly on diagram & PNG export...' : '將直接顯示於臉部圖對應位置與匯出圖片...'}"
          >
        </div>

        <!-- 簡短處置／改變記錄 -->
        <div class="operation-form__section">
          <label class="operation-form__label" for="face-proc-desc">
            ${isEn ? 'Brief Note / Change' : '簡短處置／改變記錄'}
            <span class="required">*</span>
          </label>
          <textarea
            id="face-proc-desc"
            class="operation-description face-proc-desc"
            rows="3"
            placeholder="${isEn ? 'Brief record of what was done (e.g., Botox 20U, mole removal, suture removal)...' : '簡短記錄所做的改變（例如：肉毒 20U、玻尿酸 0.5cc、冷凍除疣、拆線 4 針）...'}"
          ></textarea>
        </div>

        <!-- 醫師補充備註（可選） -->
        <div class="operation-form__section">
          <label class="operation-form__label" for="notes">
            ${isEn ? 'Follow-up Note (Optional)' : '追蹤備註（可選）'}
          </label>
          <input
            type="text"
            id="notes"
            class="face-short-tag-input face-proc-notes"
            placeholder="${isEn ? 'e.g., Review in 2 weeks...' : '例如：2 週後回診微調、勿揉壓...'}"
          >
        </div>
      </div>
    `;
  }

  generatePresetsHTML() {
    const presets = (typeof window !== 'undefined' && window.ClinicalBridge && typeof window.ClinicalBridge.getPresets === 'function')
      ? window.ClinicalBridge.getPresets('face')
      : [];
    const isEn = this.currentLanguage === 'en';
    const title = (typeof window !== 'undefined' && window.I18N)
      ? window.I18N.t('form.quickPresets')
      : (isEn ? 'Clinical Quick Presets' : '臨床快捷範本');
    const savePresetLabel = (typeof window !== 'undefined' && window.I18N)
      ? window.I18N.t('form.saveAsPreset')
      : (isEn ? '+ Save Preset' : '＋ 存為範本');

    return `
      <div class="operation-form__section clinical-presets" id="face-presets-section">
        <div class="clinical-presets__header">
          <div class="clinical-presets__label">${escapeHtml(title)}</div>
          <button type="button" class="preset-add-btn" id="face-save-preset-btn">${escapeHtml(savePresetLabel)}</button>
        </div>
        <div class="clinical-presets__list" id="face-presets-list">
          ${presets.map(p => `
            <span class="preset-chip-wrap">
              <button type="button" class="preset-chip face-preset-chip" data-preset-id="${escapeHtml(p.id)}">
                ${escapeHtml(isEn ? (p.labelEn || p.labelZh) : (p.labelZh || p.labelEn))}
              </button>
              ${p.isCustom ? `<button type="button" class="preset-del-btn face-preset-del-btn" data-delete-preset-id="${escapeHtml(p.id)}" aria-label="Delete preset">×</button>` : ''}
            </span>
          `).join('')}
        </div>
      </div>
    `;
  }

  refreshPresetsSection() {
    const section = document.getElementById('face-presets-section');
    if (!section) return;
    const temp = document.createElement('div');
    temp.innerHTML = this.generatePresetsHTML();
    const nextSection = temp.firstElementChild;
    if (nextSection) {
      section.replaceWith(nextSection);
      this.bindEvents();
    }
  }

  bindEvents() {
    const presets = (typeof window !== 'undefined' && window.ClinicalBridge && typeof window.ClinicalBridge.getPresets === 'function')
      ? window.ClinicalBridge.getPresets('face')
      : [];
    const isEn = this.currentLanguage === 'en';

    document.querySelectorAll('.face-preset-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const preset = presets.find(p => p.id === chip.dataset.presetId);
        if (!preset) return;
        this.setFormData({
          operationType: preset.operationType || 'injection',
          shortTag: preset.shortTag || '',
          description: isEn ? (preset.descEn || preset.descZh || '') : (preset.descZh || preset.descEn || ''),
          notes: isEn ? (preset.notesEn || preset.notesZh || '') : (preset.notesZh || preset.notesEn || '')
        });
        if (typeof showNotification === 'function') {
          const name = isEn ? (preset.labelEn || preset.labelZh) : (preset.labelZh || preset.labelEn);
          showNotification(window.I18N ? window.I18N.t('notify.presetApplied', { name }) : `已套用快捷範本：${name}`, 'info');
        }
      });
    });

    document.querySelectorAll('.face-preset-del-btn').forEach(delBtn => {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = delBtn.dataset.deletePresetId;
        if (window.ClinicalBridge && window.ClinicalBridge.deleteCustomPreset('face', pid)) {
          this.refreshPresetsSection();
          if (typeof showNotification === 'function') {
            showNotification(window.I18N ? window.I18N.t('notify.presetDeleted') : '已刪除自訂範本', 'info');
          }
        }
      });
    });

    const saveBtn = document.getElementById('face-save-preset-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const data = this.getFormData();
        if (!data.description) {
          if (typeof showNotification === 'function') {
            showNotification(window.I18N ? window.I18N.t('notify.presetEmpty') : '請先填寫簡短記錄再存為範本', 'warning');
          }
          return;
        }
        const promptMsg = window.I18N ? window.I18N.t('form.presetNamePrompt') : '輸入新快捷範本名稱：';
        const name = window.prompt(promptMsg, data.shortTag || data.description.slice(0, 10));
        if (!name || !name.trim()) return;
        window.ClinicalBridge.addCustomPreset('face', {
          labelZh: name.trim(),
          labelEn: name.trim(),
          operationType: data.operationType,
          shortTag: data.shortTag,
          descZh: data.description,
          descEn: data.description,
          notesZh: data.notes,
          notesEn: data.notes
        });
        this.refreshPresetsSection();
        if (typeof showNotification === 'function') {
          showNotification(window.I18N ? window.I18N.t('notify.presetSaved', { name: name.trim() }) : `已新增範本：${name.trim()}`, 'success');
        }
      });
    }
  }

  validateForm() {
    const isEn = this.currentLanguage === 'en';
    const errors = [];
    const op = document.querySelector('input[name="face-proc-type"]:checked');
    const desc = (document.getElementById('face-proc-desc')?.value || document.getElementById('notes')?.value || '').trim();
    if (!op) errors.push(isEn ? 'Please select procedure type' : '請選擇處置類別');
    if (!desc) errors.push(isEn ? 'Please enter brief record' : '請輸入簡短處置記錄');
    return { valid: errors.length === 0, errors };
  }

  getFormData() {
    const op = document.querySelector('input[name="face-proc-type"]:checked')?.value || 'other';
    const shortTag = (document.getElementById('face-short-tag-input')?.value || document.getElementById('face-short-tag')?.value || '').trim();
    const description = (document.getElementById('face-proc-desc')?.value || document.getElementById('notes')?.value || '').trim();
    const notes = (document.getElementById('notes')?.value || document.getElementById('face-proc-notes')?.value || '').trim();
    const syncBilateral = Boolean(document.getElementById('face-sync-bilateral')?.checked);

    const typeInfo = this.procedureTypes.find(t => t.id === op);
    const defaultShort = typeInfo ? (this.currentLanguage === 'en' ? typeInfo.shortEn : typeInfo.shortZh) : '';

    return {
      operationType: op,
      shortTag: shortTag || defaultShort,
      description,
      notes,
      syncBilateral
    };
  }

  setFormData(data) {
    if (!data) return;
    if (data.operationType) {
      const radio = document.querySelector(`input[name="face-proc-type"][value="${data.operationType}"]`);
      if (radio) radio.checked = true;
    }
    const tagEl = document.getElementById('face-short-tag-input') || document.getElementById('face-short-tag');
    if (tagEl) tagEl.value = data.shortTag || '';
    const descEl = document.getElementById('face-proc-desc');
    if (descEl) descEl.value = data.description || '';
    const notesEl = document.getElementById('notes') || document.getElementById('face-proc-notes');
    if (notesEl) notesEl.value = data.notes || '';
  }

  /**
   * 產出醫美微整多部位批次表單 HTML
   * @param {Array<object>} regions - 已選取的區域陣列
   * @returns {string} HTML 字串
   */
  generateBatchFormHTML(regions = []) {
    this.currentLanguage = (typeof window !== 'undefined' && window.I18N && window.I18N.lang()) || 'zh';
    const isEn = this.currentLanguage === 'en';

    return `
      <div class="face-batch-form">
        <!-- 頂部一鍵套用同課程 -->
        <div class="face-batch-quick-apply">
          <div class="face-batch-quick-apply__title">
            ${isEn ? '⚡ Quick Apply to All Selected Regions:' : '⚡ 一鍵套用同療程至所有已選部位：'}
          </div>
          <div class="face-batch-quick-apply__controls">
            <select id="face-batch-apply-type" class="form-control face-batch-apply-select">
              <option value="botox">${isEn ? 'Botox (U)' : '肉毒桿菌 (U)'}</option>
              <option value="filler">${isEn ? 'Filler (cc)' : '玻尿酸 (cc)'}</option>
              <option value="laser">${isEn ? 'Laser (Shots)' : '光電雷射 (發)'}</option>
              <option value="thread">${isEn ? 'Thread Lift (Threads)' : '埋線拉提 (條)'}</option>
              <option value="derm">${isEn ? 'Derm Proc (Sessions)' : '皮膚處置 (次)'}</option>
            </select>
            <input type="number" id="face-batch-apply-dose" class="form-control face-batch-apply-dose" placeholder="${isEn ? 'Dose' : '劑量'}" min="0" step="any">
            <button type="button" id="face-batch-apply-all-btn" class="btn btn--secondary">
              ${isEn ? 'Apply All' : '一鍵套用'}
            </button>
          </div>
        </div>

        <!-- 各部位清單列 -->
        <div class="face-batch-rows">
          ${regions.map(r => {
            const regionName = (isEn && r.nameEn) ? r.nameEn : (r.nameZh || r.name || r.id);
            const side = r.side || 'mid';
            const sideText = side === 'right' ? (isEn ? 'R' : '右 (R)') : side === 'left' ? (isEn ? 'L' : '左 (L)') : (isEn ? 'Mid' : '中 (Mid)');
            return `
              <div class="face-batch-row" data-region-id="${escapeHtml(r.id)}">
                <div class="face-batch-row__label">
                  <span class="face-batch-row__name">${escapeHtml(regionName)}</span>
                  <span class="side-badge side-badge--${escapeHtml(side)}">${escapeHtml(sideText)}</span>
                </div>
                <div class="face-batch-row__inputs">
                  <select class="face-batch-proc-type form-control">
                    <option value="botox">${isEn ? 'Botox' : '肉毒'}</option>
                    <option value="filler">${isEn ? 'Filler' : '玻尿酸'}</option>
                    <option value="laser">${isEn ? 'Laser' : '雷射'}</option>
                    <option value="thread">${isEn ? 'Thread' : '埋線'}</option>
                    <option value="derm">${isEn ? 'Derm' : '處置'}</option>
                  </select>
                  <div class="face-batch-dose-wrap">
                    <input type="number" class="face-batch-dose form-control" placeholder="${isEn ? 'Dose' : '劑量'}" min="0" step="any">
                    <span class="face-batch-unit">U</span>
                  </div>
                  <input type="text" class="face-batch-notes form-control" placeholder="${isEn ? 'Note...' : '備註...'}">
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- 底部劑量 Totalizer -->
        <div class="face-batch-totalizer-box">
          <div id="face-batch-totalizer" class="face-batch-totalizer">
            ${isEn ? 'Total: 0' : '總計：尚未輸入劑量'}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 綁定批次表單事件
   */
  bindBatchEvents() {
    const rows = document.querySelectorAll('.face-batch-row');
    rows.forEach(row => {
      const typeSelect = row.querySelector('.face-batch-proc-type');
      const unitSpan = row.querySelector('.face-batch-unit');
      const doseInput = row.querySelector('.face-batch-dose');

      if (typeSelect) {
        typeSelect.addEventListener('change', () => {
          if (unitSpan) {
            unitSpan.textContent = this.procUnits[typeSelect.value] || '';
          }
          this.calculateTotals();
        });
      }

      if (doseInput) {
        doseInput.addEventListener('input', () => this.calculateTotals());
        doseInput.addEventListener('change', () => this.calculateTotals());
      }
    });

    const applyBtn = document.getElementById('face-batch-apply-all-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const applyType = document.getElementById('face-batch-apply-type')?.value || 'botox';
        const applyDose = document.getElementById('face-batch-apply-dose')?.value || '';

        rows.forEach(row => {
          const typeSelect = row.querySelector('.face-batch-proc-type');
          const unitSpan = row.querySelector('.face-batch-unit');
          const doseInput = row.querySelector('.face-batch-dose');

          if (typeSelect) {
            typeSelect.value = applyType;
          }
          if (unitSpan) {
            unitSpan.textContent = this.procUnits[applyType] || '';
          }
          if (doseInput && applyDose !== '') {
            doseInput.value = applyDose;
          }
        });
        this.calculateTotals();
      });
    }

    this.calculateTotals();
  }

  /**
   * 即時加總劑量
   */
  calculateTotals() {
    const isEn = this.currentLanguage === 'en';
    const rows = document.querySelectorAll('.face-batch-row');
    const totalsByType = {
      botox: 0,
      filler: 0,
      laser: 0,
      thread: 0,
      derm: 0
    };
    let hasAnyDose = false;

    rows.forEach(row => {
      const type = row.querySelector('.face-batch-proc-type')?.value || 'botox';
      const doseVal = parseFloat(row.querySelector('.face-batch-dose')?.value);
      if (!isNaN(doseVal) && doseVal > 0) {
        hasAnyDose = true;
        totalsByType[type] = (totalsByType[type] || 0) + doseVal;
      }
    });

    const totalizer = document.getElementById('face-batch-totalizer');
    if (!totalizer) return;

    if (!hasAnyDose) {
      totalizer.textContent = isEn ? 'Total: 0' : '總計：0';
      return;
    }

    const typeLabels = {
      botox: isEn ? 'Botox' : '肉毒',
      filler: isEn ? 'Filler' : '玻尿酸',
      laser: isEn ? 'Laser' : '雷射',
      thread: isEn ? 'Thread' : '埋線',
      derm: isEn ? 'Derm' : '處置'
    };

    const parts = [];
    Object.entries(totalsByType).forEach(([t, sum]) => {
      if (sum > 0) {
        const rounded = Math.round(sum * 100) / 100;
        const unit = this.procUnits[t] || '';
        parts.push(`${typeLabels[t]}總計 ${rounded}${unit}`);
      }
    });

    totalizer.textContent = parts.join(' | ');
  }

  /**
   * 取得批次表單資料
   * @returns {Array<object>}
   */
  getBatchFormData() {
    return Array.from(document.querySelectorAll('.face-batch-row')).map(row => {
      const regionId = row.dataset.regionId;
      const typeSelect = row.querySelector('.face-batch-proc-type');
      const doseInput = row.querySelector('.face-batch-dose');
      const notesInput = row.querySelector('.face-batch-notes');
      const procType = typeSelect ? typeSelect.value : 'botox';
      const dose = doseInput ? doseInput.value.trim() : '';
      const unit = this.procUnits[procType] || '';
      const shortTag = dose ? `${dose}${unit}` : '';
      return {
        regionId,
        procedureType: procType,
        dose,
        unit,
        shortTag,
        notes: notesInput ? notesInput.value.trim() : ''
      };
    });
  }

  /**
   * 驗證批次表單
   */
  validateBatchForm() {
    return { valid: true, errors: [] };
  }
}
