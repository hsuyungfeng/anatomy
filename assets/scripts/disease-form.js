/* ================================================
   疾病表單模組
   ================================================ */

class DiseaseForm {
  /**
   * 初始化疾病表單
   * @param {object} options - 配置選項
   */
  constructor(options = {}) {
    this.container = options.container || $('#disease-form-container');
    this.diseaseData = options.diseaseData || null;
    this.selectedDiseases = [];
    this.treatmentNotes = '';
    this.currentLanguage = (window.I18N && window.I18N.lang()) || (document.documentElement.lang === 'en' ? 'en' : 'zh');
    this.systemId = options.systemId || 'teeth'; // 預設系統 ID
    this.diseases = []; // 存儲當前系統的疾病列表
    this.selectedSurfaces = [];

    // 初始化時先加載疾病，然後渲染（非同步，不阻塞）
    if (this.container) {
      this.loadDiseases(this.systemId).then(() => {
        return this.render();
      }).catch(error => {
        console.error('Error initializing disease form:', error);
      });
    }

    // 監聽語言變更事件
    document.addEventListener('language:changed', (e) => {
      this.currentLanguage = e.detail.language;
      this.updateLanguageDisplay();
    });
  }

  /**
   * 加載特定系統的疾病數據
   * @param {string} systemId - 解剖系統 ID
   */
  async loadDiseases(systemId = 'teeth') {
    this.systemId = systemId;

    try {
      const response = await fetch('/data/disease-categories.json');
      const data = await response.json();

      // 查找系統分類
      let systemCategory = null;
      if (data.anatomicalSystems && Array.isArray(data.anatomicalSystems)) {
        systemCategory = data.anatomicalSystems.find(sys => sys.systemId === systemId);
      } else if (Array.isArray(data)) {
        systemCategory = data.find(sys => sys.systemId === systemId);
      }

      if (!systemCategory) {
        if (systemId !== 'face' && systemId !== 'tcm') {
          console.warn(`未找到系統的疾病: ${systemId}`);
        }
        this.diseases = [];
        return;
      }

      this.diseases = systemCategory.diseases || [];
      console.log(`已加載 ${this.diseases.length} 個疾病，系統: ${systemId}`);
    } catch (error) {
      console.error('加載疾病數據失敗:', error);
      this.diseases = [];
    }
  }

  /**
   * 渲染表單
   */
  async render() {
    if (!this.container) return;

    // 如果疾病列表為空，先加載該系統的疾病
    if (!this.diseases || this.diseases.length === 0) {
      await this.loadDiseases(this.systemId);
    }

    this.currentLanguage = (window.I18N && window.I18N.lang()) || (document.documentElement.lang === 'en' ? 'en' : 'zh');
    const isEn = this.currentLanguage === 'en';

    let html = '<div class="disease-form">';

    // 表單標題和提示
    const titleText = isEn ? 'Select Diagnosis' : '選擇疾病診斷';
    const hintText = isEn ? 'Multiple selections allowed' : '可複選多個疾病';
    const errorMsg = isEn ? 'Failed to load disease list' : '無法加載疾病列表';
    html += `
      <div class="disease-form__header">
        <h3 class="disease-form__title" data-en="Select Diagnosis">
          ${titleText}
        </h3>
        <p class="disease-form__hint" data-en="Multiple selections allowed">
          ${hintText}
        </p>
      </div>
    `;

    // 疾病分類
    html += '<div class="disease-form__categories">';

    // 臨床快捷範本 Chips（含自訂範本新增與刪除）
    const presets = (window.ClinicalBridge && typeof window.ClinicalBridge.getPresets === 'function')
      ? window.ClinicalBridge.getPresets(this.systemId)
      : [];
    const presetTitle = window.I18N ? window.I18N.t('form.quickPresets') : (isEn ? 'Clinical Quick Presets' : '臨床快捷範本');
    const savePresetLabel = window.I18N ? window.I18N.t('form.saveAsPreset') : (isEn ? '+ Save Preset' : '＋ 存為範本');
    html += `
      <div class="clinical-presets">
        <div class="clinical-presets__header">
          <div class="clinical-presets__label">${escapeHtml(presetTitle)}</div>
          <button type="button" class="preset-add-btn" id="disease-save-preset-btn">${escapeHtml(savePresetLabel)}</button>
        </div>
        <div class="clinical-presets__list" id="disease-presets-list">
          ${presets.map(p => `
            <span class="preset-chip-wrap">
              <button type="button" class="preset-chip" data-preset-id="${escapeHtml(p.id)}">
                ${escapeHtml(isEn ? (p.labelEn || p.labelZh) : (p.labelZh || p.labelEn))}
              </button>
              ${p.isCustom ? `<button type="button" class="preset-del-btn" data-delete-preset-id="${escapeHtml(p.id)}" aria-label="Delete preset">×</button>` : ''}
            </span>
          `).join('')}
        </div>
      </div>
    `;

    // 牙齒系統專用：受影響牙面（M/O/D/B/L/I）快選
    if (this.systemId === 'teeth') {
      const surfaceLabel = window.I18N ? window.I18N.t('form.toothSurfaces') : (isEn ? 'Affected Surfaces (Optional)' : '受影響牙面（可選）');
      const surfaces = [
        { code: 'M', title: isEn ? 'Mesial' : '近心面 (M)' },
        { code: 'O', title: isEn ? 'Occlusal' : '咬合面 (O)' },
        { code: 'D', title: isEn ? 'Distal' : '遠心面 (D)' },
        { code: 'B', title: isEn ? 'Buccal' : '頰側面 (B)' },
        { code: 'L', title: isEn ? 'Lingual' : '舌側面 (L)' },
        { code: 'I', title: isEn ? 'Incisal' : '切端 (I)' }
      ];
      html += `
        <div class="tooth-surface-selector">
          <div class="tooth-surface-selector__label">${escapeHtml(surfaceLabel)}</div>
          <div class="tooth-surface-selector__buttons">
            ${surfaces.map(s => `
              <button type="button" class="surface-btn" data-surface="${s.code}" title="${escapeHtml(s.title)}" aria-pressed="false">${s.code}</button>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (this.diseases && this.diseases.length > 0) {
      html += this.renderDiseaseList();
    } else {
      html += `<p class="error-message">${errorMsg}</p>`;
    }

    html += '</div>';

    // 療程摘要（其他備註）
    const notesLabelText = isEn ? 'Treatment Summary' : '療程摘要';
    const notesPlaceholder = isEn
      ? 'Enter treatment summary or other notes...'
      : '輸入療程摘要或其他備註...';
    html += `
      <div class="disease-form__notes">
        <label for="treatment-notes">${notesLabelText}</label>
        <textarea
          id="treatment-notes"
          class="treatment-notes-input"
          placeholder="${notesPlaceholder}"
          rows="4"></textarea>
      </div>
    `;

    html += '</div>';

    this.container.innerHTML = html;
    this.setupEventListeners();
  }

  /**
   * 渲染疾病列表
   * @returns {string} HTML
   */
  renderDiseaseList() {
    let html = '<div class="disease-list">';

    if (!this.diseases || !Array.isArray(this.diseases)) {
      return html + '</div>';
    }

    const isEn = this.currentLanguage === 'en';

    this.diseases.forEach((disease) => {
      const displayName = isEn ? (disease.nameEn || disease.name) : disease.name;
      const icdBadge = disease.icd10 ? `<span class="icd10-badge">${escapeHtml(disease.icd10)}</span>` : '';
      html += `
        <div class="disease-item">
          <input
            type="checkbox"
            id="disease-${escapeHtml(disease.id)}"
            class="disease-checkbox"
            value="${escapeHtml(disease.id)}"
            data-name="${escapeHtml(disease.name)}"
            data-name-en="${escapeHtml(disease.nameEn || '')}"
            data-icd10="${escapeHtml(disease.icd10 || '')}">
          <label for="disease-${escapeHtml(disease.id)}">
            ${escapeHtml(displayName)} ${icdBadge}
          </label>
        </div>
      `;
    });

    html += '</div>';
    return html;
  }

  /**
   * 渲染分類
   * @param {object} category - 分類資料
   * @returns {string} HTML
   */
  renderCategory(category) {
    let html = '<div class="disease-list">';

    let diseases = null;

    if (category && category.diseases && Array.isArray(category.diseases)) {
      diseases = category.diseases;
    } else if (category && category.orderingSystem && category.orderingSystem.diseases) {
      diseases = category.orderingSystem.diseases;
    } else if (category && category.locations && Array.isArray(category.locations)) {
      // 疾病可能在 locations 中
      category.locations.forEach((loc) => {
        if (loc && loc.diseases && !diseases) {
          diseases = loc.diseases;
        }
      });
    }

    if (diseases && Array.isArray(diseases)) {
      diseases.forEach((disease) => {
        html += `
          <div class="disease-item">
            <input
              type="checkbox"
              id="disease-${escapeHtml(disease.id)}"
              class="disease-checkbox"
              value="${escapeHtml(disease.id)}"
              data-name="${escapeHtml(disease.name)}"
              data-name-en="${escapeHtml(disease.nameEn)}"
              data-icd10="${escapeHtml(disease.icd10 || disease.id)}">
            <label for="disease-${escapeHtml(disease.id)}">
              ${escapeHtml(disease.name)}
            </label>
          </div>
        `;
      });
    }

    html += '</div>';
    return html;
  }

  /**
   * 設置事件監聽
   */
  setupEventListeners() {
    // 複選框
    $$('.disease-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => this.handleCheckboxChange(e));
    });

    // 牙面按鈕
    $$('.surface-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.surface;
        const active = btn.classList.toggle('active');
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) {
          if (!this.selectedSurfaces.includes(code)) this.selectedSurfaces.push(code);
        } else {
          this.selectedSurfaces = this.selectedSurfaces.filter(s => s !== code);
        }
      });
    });

    // 臨床快捷範本：套用、新增、刪除
    $$('.preset-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        this.applyPreset(chip.dataset.presetId);
      });
    });

    $$('.preset-del-btn').forEach(delBtn => {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = delBtn.dataset.deletePresetId;
        if (window.ClinicalBridge && window.ClinicalBridge.deleteCustomPreset(this.systemId, pid)) {
          const current = this.getFormData();
          this.render().then(() => this.setFormData(current));
          if (typeof showNotification === 'function') {
            showNotification(window.I18N ? window.I18N.t('notify.presetDeleted') : '已刪除自訂範本', 'info');
          }
        }
      });
    });

    const savePresetBtn = $('#disease-save-preset-btn');
    if (savePresetBtn) {
      savePresetBtn.addEventListener('click', () => {
        const data = this.getFormData();
        if (!data.diseases || data.diseases.length === 0) {
          if (typeof showNotification === 'function') {
            showNotification(window.I18N ? window.I18N.t('notify.presetEmpty') : '請先勾選疾病或填寫內容再存為範本', 'warning');
          }
          return;
        }
        const promptMsg = window.I18N ? window.I18N.t('form.presetNamePrompt') : '輸入新快捷範本名稱：';
        const name = window.prompt(promptMsg, data.diseases.map(d => d.name).join('＋'));
        if (!name || !name.trim()) return;
        window.ClinicalBridge.addCustomPreset(this.systemId, {
          labelZh: name.trim(),
          labelEn: name.trim(),
          diseaseIds: data.diseases.map(d => d.id),
          surfaces: data.toothSurfaces || [],
          notesZh: data.treatmentNotes || '',
          notesEn: data.treatmentNotes || ''
        });
        this.render().then(() => this.setFormData(data));
        if (typeof showNotification === 'function') {
          showNotification(window.I18N ? window.I18N.t('notify.presetSaved', { name: name.trim() }) : `已新增範本：${name.trim()}`, 'success');
        }
      });
    }

    // 治療摘要文本框
    const notesInput = $('#treatment-notes');
    if (notesInput) {
      notesInput.addEventListener('change', (e) => {
        this.treatmentNotes = e.target.value;
      });
      notesInput.addEventListener('input', (e) => {
        this.treatmentNotes = e.target.value;
      });
    }
  }

  /**
   * 套用臨床快捷範本
   * @param {string} presetId
   */
  applyPreset(presetId) {
    const presets = (window.ClinicalBridge && typeof window.ClinicalBridge.getPresets === 'function')
      ? window.ClinicalBridge.getPresets(this.systemId)
      : [];
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;

    const isEn = this.currentLanguage === 'en';
    this.setFormData({
      diseases: (preset.diseaseIds || []).map(id => ({ id })),
      toothSurfaces: preset.surfaces || [],
      treatmentNotes: isEn ? (preset.notesEn || preset.notesZh || '') : (preset.notesZh || '')
    });

    if (typeof showNotification === 'function') {
      const name = isEn ? (preset.labelEn || preset.labelZh) : (preset.labelZh || preset.labelEn);
      const msg = window.I18N ? window.I18N.t('notify.presetApplied', { name }) : `已套用快捷範本：${name}`;
      showNotification(msg, 'info');
    }
  }

  /**
   * 處理複選框變化
   * @param {Event} e - 事件
   */
  handleCheckboxChange(e) {
    const checkbox = e.target;
    const diseaseId = checkbox.value;
    const diseaseName = checkbox.dataset.name;
    const diseaseNameEn = checkbox.dataset.nameEn;
    const diseaseIcd10 = checkbox.dataset.icd10 || '';

    if (checkbox.checked) {
      if (!this.selectedDiseases.find(d => d.id === diseaseId)) {
        const entry = {
          id: diseaseId,
          name: diseaseName,
          nameEn: diseaseNameEn
        };
        if (diseaseIcd10) entry.icd10 = diseaseIcd10;
        this.selectedDiseases.push(entry);
      }
    } else {
      this.selectedDiseases = this.selectedDiseases.filter(d => d.id !== diseaseId);
    }
  }

  /**
   * 獲取表單資料
   * @returns {object} 表單資料
   */
  getFormData() {
    return {
      diseases: this.selectedDiseases,
      toothSurfaces: [...this.selectedSurfaces],
      treatmentNotes: this.treatmentNotes
    };
  }

  /**
   * 重置表單
   */
  reset() {
    this.selectedDiseases = [];
    this.selectedSurfaces = [];
    this.treatmentNotes = '';

    $$('.disease-checkbox').forEach(checkbox => checkbox.checked = false);
    $$('.surface-btn').forEach(btn => {
      btn.classList.remove('active');
      btn.setAttribute('aria-pressed', 'false');
    });
    const notesInput = $('#treatment-notes');
    if (notesInput) notesInput.value = '';
  }

  /**
   * 設置表單資料
   * @param {object} data - 表單資料
   */
  setFormData(data) {
    this.reset();

    if (data.diseases) {
      data.diseases.forEach(disease => {
        const checkbox = $(`#disease-${disease.id}`);
        if (checkbox) {
          checkbox.checked = true;
          this.handleCheckboxChange({ target: checkbox });
        }
      });
    }

    if (Array.isArray(data.toothSurfaces)) {
      this.selectedSurfaces = [...data.toothSurfaces];
      $$('.surface-btn').forEach(btn => {
        const active = this.selectedSurfaces.includes(btn.dataset.surface);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    if (data.treatmentNotes) {
      this.treatmentNotes = data.treatmentNotes;
      const notesInput = $('#treatment-notes');
      if (notesInput) notesInput.value = data.treatmentNotes;
    }
  }

  /**
   * 更新表單語言顯示
   */
  updateLanguageDisplay() {
    // 更新表單標題
    const formTitle = $('.disease-form__title');
    if (formTitle) {
      formTitle.textContent = this.currentLanguage === 'en'
        ? 'Select Diagnosis'
        : '選擇疾病診斷';
    }

    // 更新提示文字
    const formHint = $('.disease-form__hint');
    if (formHint) {
      formHint.textContent = this.currentLanguage === 'en'
        ? 'Multiple selections allowed'
        : '可複選多個疾病';
    }

    // 更新療程摘要標籤
    const notesLabel = $('label[for="treatment-notes"]');
    if (notesLabel) {
      notesLabel.textContent = this.currentLanguage === 'en' ? 'Treatment Summary' : '療程摘要';
    }

    // 更新文本框佔位符
    const notesInput = $('#treatment-notes');
    if (notesInput) {
      notesInput.placeholder = this.currentLanguage === 'en'
        ? 'Enter treatment summary or other notes...'
        : '輸入療程摘要或其他備註...';
    }

    // 更新各疾病複選框標籤
    $$('.disease-item').forEach(item => {
      const checkbox = item.querySelector('.disease-checkbox');
      const label = item.querySelector('label');
      if (checkbox && label) {
        label.textContent = this.currentLanguage === 'en'
          ? (checkbox.dataset.nameEn || checkbox.dataset.name)
          : checkbox.dataset.name;
      }
    });
  }
}
