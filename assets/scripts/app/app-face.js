/* ================================================
   臉部系統模組 (Face System - 醫美微整、臉部處置與小手術)
   ================================================ */

defineAppMethods({
  /**
   * 渲染臉部結構化 SVG 圖並掛載縮放視口
   */
  async renderFaceMap() {
    const container = document.getElementById('face-map-view');
    if (!container || typeof FaceMap === 'undefined') return;

    const lang = (window.I18N && window.I18N.lang()) || (document.documentElement.lang === 'en' ? 'en' : 'zh');
    const mode = this.currentFaceMode || 'aesthetic';
    const isEducation = this.appMode === 'education';

    this.faceMap = FaceMap.render(container, {
      lang,
      mode,
      multiSelect: mode !== 'surgical' && !isEducation,
      bilateralMirror: this.faceMirrorEnabled !== false,
      onSelect: (region) => this.openFaceModal(region),
      onSelectionChange: (selected) => this.handleFaceSelectionChange(selected)
    });

    if (typeof SvgViewport !== 'undefined' && this.faceMap && this.faceMap.svg) {
      if (this.svgViewport) {
        this.svgViewport.detach();
      }
      this.svgViewport = SvgViewport.attach(this.faceMap.svg, {
        maxZoom: 4,
        onZoomChange: () => this.updateSvgZoomDisplay()
      });
      this.updateSvgZoomDisplay();
    }

    this.refreshFaceMapRecords();
  },

  /**
   * 更新臉部子標籤頁可見性與按鈕狀態
   * @param {string} systemId - 系統 ID
   * @param {boolean} resetToAesthetic - 是否重設為醫美微整
   */
  updateFaceSubTabs(systemId, resetToAesthetic = false) {
    const faceSubTabs = document.getElementById('face-sub-tabs');
    const isFace = (systemId === 'face');

    if (faceSubTabs) {
      if (isFace) {
        faceSubTabs.hidden = false;
        faceSubTabs.classList.add('teeth-sub-tabs--visible', 'face-sub-tabs--visible');
        if (resetToAesthetic || !this.currentFaceMode) {
          this.currentFaceMode = 'aesthetic';
        }
        const tabs = faceSubTabs.querySelectorAll('.sub-tab, .face-tab');
        tabs.forEach(t => {
          const mode = t.dataset.faceMode;
          const isActive = (mode === this.currentFaceMode);
          t.classList.toggle('face-tab--active', isActive);
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
      } else {
        faceSubTabs.hidden = true;
        faceSubTabs.classList.remove('teeth-sub-tabs--visible', 'face-sub-tabs--visible');
      }
    }

    // 控制工具欄按鈕
    const mirrorToggle = document.getElementById('face-mirror-toggle');
    const batchOpenBtn = document.getElementById('face-batch-open-btn');
    const batchClearBtn = document.getElementById('face-batch-clear-btn');
    const showAestheticTools = isFace && (this.currentFaceMode === 'aesthetic');

    if (mirrorToggle) {
      mirrorToggle.hidden = !showAestheticTools;
      if (showAestheticTools) {
        mirrorToggle.setAttribute('aria-pressed', this.faceMirrorEnabled !== false ? 'true' : 'false');
      }
    }
    if (batchOpenBtn) {
      batchOpenBtn.hidden = !showAestheticTools;
    }
    if (batchClearBtn) {
      batchClearBtn.hidden = !showAestheticTools;
    }
  },

  /**
   * 切換臉部子分頁模式 (aesthetic / surgical)
   * @param {'aesthetic'|'surgical'} mode
   */
  handleFaceModeChange(mode) {
    if (this.faceMap && typeof this.faceMap.clearSelection === 'function') {
      this.faceMap.clearSelection();
    }
    this.currentFaceMode = mode;
    this.updateFaceSubTabs('face', false);
    this.renderFaceMap();
  },

  /**
   * 處理多選區域變更
   * @param {Array<object>} selected
   */
  handleFaceSelectionChange(selected = []) {
    const batchBtn = document.getElementById('face-batch-open-btn');
    if (batchBtn) {
      const count = selected.length;
      batchBtn.disabled = (count === 0);
      const isEn = window.I18N && window.I18N.lang() === 'en';
      batchBtn.textContent = isEn
        ? `Batch Fill (${count})`
        : `填寫已選 ${count} 區療程`;
    }
  },

  /**
   * 開啟醫美微整批次視窗
   */
  openFaceBatchModal() {
    if (!this.faceMap || !this.faceProcedureForm) return;
    const selected = this.faceMap.getSelectedRegions();
    if (!selected || selected.length === 0) return;

    this.isFaceBatchModal = true;
    this.editingAnnotationId = null;

    const modal = document.getElementById('disease-modal');
    if (!modal) return;

    // 隱藏非臉部表單容器
    const diseaseForm = document.getElementById('disease-form-container');
    if (diseaseForm) diseaseForm.hidden = true;
    const bodyForm = document.getElementById('body-operation-form');
    if (bodyForm) bodyForm.hidden = true;

    // 準備臉部表單容器
    let faceContainer = document.getElementById('face-procedure-form-container');
    if (!faceContainer) {
      faceContainer = document.createElement('div');
      faceContainer.id = 'face-procedure-form-container';
      const body = modal.querySelector('.modal__body');
      if (body) body.appendChild(faceContainer);
    }
    faceContainer.hidden = false;

    const isEn = window.I18N && window.I18N.lang() === 'en';
    const titleEl = document.getElementById('modal-title');
    if (titleEl) {
      titleEl.textContent = isEn
        ? `Batch Aesthetic Procedures (${selected.length} Regions)`
        : `醫美微整批次處置（已選 ${selected.length} 區）`;
    }

    faceContainer.innerHTML = this.faceProcedureForm.generateBatchFormHTML(selected);
    this.faceProcedureForm.bindBatchEvents();

    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('modal--open');
    modal.setAttribute('data-system', 'face');
  },

  /**
   * 儲存醫美微整多部位批次記錄（單次寫入）
   */
  async saveFaceBatchRecords() {
    if (!this.faceProcedureForm || !this.faceMap) return;
    const batchData = this.faceProcedureForm.getBatchFormData();
    if (!batchData || batchData.length === 0) return;

    const now = new Date().toISOString();
    const annotations = batchData.map(item => {
      const reg = (typeof FaceMap !== 'undefined' && FaceMap.REGION_MAP[item.regionId]) || {};
      const locName = reg.nameZh || reg.name || item.regionId;
      const locNameEn = reg.nameEn || reg.name_en || '';
      const side = reg.side || 'mid';
      const sidePrefix = side === 'right' ? '(R)' : side === 'left' ? '(L)' : '';
      const typeLabel = item.procedureType;
      const desc = `${locName} ${sidePrefix} [${item.shortTag || typeLabel}] ${item.notes}`.trim();
      return {
        annotationId: generateUUID(),
        system: 'face',
        faceMode: 'aesthetic',
        faceRegionId: item.regionId,
        locationName: locName,
        locationNameEn: locNameEn,
        side: side,
        source: 'face-map',
        operationType: item.procedureType,
        procedureType: item.procedureType,
        dose: item.dose,
        unit: item.unit,
        shortTag: item.shortTag,
        description: desc,
        notes: item.notes,
        createdAt: now,
        updatedAt: now
      };
    });

    try {
      this.recordManager.addAnnotationsBatch('face', annotations);

      this.faceMap.clearSelection();
      this.closeDiseaseModal();
      this.refreshFaceMapRecords();

      const allRecords = this.loadMedicalRecords();
      const records = this.filterRecordsBySystem(allRecords, this.currentSystemId);
      const grouped = this.groupRecordsByStructure(records);
      this.renderGroupedRecords(grouped);

      if (this.recordStatistics) {
        this.recordStatistics.updateDisplay();
      }
      if (typeof this.notifyHostChange === 'function') {
        this.notifyHostChange();
      }

      showNotification('醫美微整批次記錄已保存', 'success');
    } catch (error) {
      console.error('[saveFaceBatchRecords] 保存失敗:', error);
      showNotification('保存失敗，請重試', 'error');
    }
  },

  /**
   * 刷新臉部圖上的病歷標記與短標籤膠囊（如 R 20U、拆線）
   */
  refreshFaceMapRecords() {
    if (!this.faceMap || !this.recordManager) return;
    const records = this.recordManager.getAnnotationsBySystem('face');
    const currentMode = this.currentFaceMode || 'aesthetic';
    const infoByRegion = {};
    records.forEach(r => {
      const mode = (typeof FaceMap !== 'undefined' && typeof FaceMap.resolveFaceMode === 'function')
        ? FaceMap.resolveFaceMode(r)
        : (r.faceMode || 'aesthetic');
      if (mode !== currentMode) return;

      const regId = r.faceRegionId || r.bodyRegionId;
      if (!regId) return;
      if (!infoByRegion[regId]) {
        infoByRegion[regId] = { count: 0, tag: '', side: r.side };
      }
      infoByRegion[regId].count += 1;
      // 保留最新一筆的短標記顯示於圖上
      if (r.shortTag) {
        infoByRegion[regId].tag = r.shortTag;
      }
    });
    this.faceMap.setRecords(infoByRegion);
  },

  /**
   * 點選臉部部位時開啟速記視窗（或衛教模式下開啟中央放大衛教視窗）
   * @param {object} region
   */
  openFaceModal(region) {
    if (!region) return;
    this.isFaceBatchModal = false;
    this.currentFaceRegion = {
      ...region,
      name: region.nameZh,
      name_en: region.nameEn
    };
    this.openDiseaseModal(null, this.currentFaceRegion);
  },

  /**
   * 儲存或更新臉部處置記錄（支援一鍵同步雙側 R+L）
   */
  async saveFaceRecord() {
    if (!this.faceProcedureForm) return;
    const validation = this.faceProcedureForm.validateForm();
    if (!validation.valid) {
      showNotification(validation.errors.join('\n'), 'warning');
      return;
    }

    const data = this.faceProcedureForm.getFormData();
    const reg = this.currentFaceRegion;
    if (!reg) return;

    const isEditing = Boolean(this.editingAnnotationId);
    const now = new Date().toISOString();
    const currentMode = this.currentFaceMode || (reg.id.startsWith('face-surg-') ? 'surgical' : 'aesthetic');

    try {
      if (isEditing) {
        this.recordManager.updateAnnotation(this.editingAnnotationId, {
          operationType: data.operationType,
          shortTag: data.shortTag,
          description: data.description,
          notes: data.notes,
          updatedAt: now
        });
      } else {
        const buildAnno = (targetReg) => ({
          annotationId: generateUUID(),
          system: 'face',
          faceMode: currentMode,
          faceRegionId: targetReg.id,
          locationName: targetReg.nameZh || targetReg.name || targetReg.id,
          locationNameEn: targetReg.nameEn || targetReg.name_en || '',
          side: targetReg.side || 'mid',
          source: 'face-map',
          operationType: data.operationType,
          procedureType: data.operationType,
          shortTag: data.shortTag,
          description: data.description,
          notes: data.notes,
          createdAt: now,
          updatedAt: now
        });

        this.recordManager.addAnnotation('face', buildAnno(reg));

        // 若勾選「同步記錄雙側 (R+L)」且有對側部位，自動建立對側記錄
        if (data.syncBilateral && reg.pair && typeof FaceMap !== 'undefined' && FaceMap.REGION_MAP[reg.pair]) {
          const pairReg = FaceMap.REGION_MAP[reg.pair];
          this.recordManager.addAnnotation('face', buildAnno(pairReg));
        }
      }

      this.closeDiseaseModal();
      this.refreshFaceMapRecords();
      await this.loadAndDisplayRecords();
      if (this.recordStatistics) {
        this.recordStatistics.updateDisplay();
      }
      if (typeof this.notifyHostChange === 'function') {
        this.notifyHostChange();
      }

      const msg = isEditing
        ? (window.I18N ? window.I18N.t('notify.updateSuccess') : '病歷記錄已更新')
        : (window.I18N ? window.I18N.t('notify.faceSaveSuccess') : '臉部處置記錄已保存');
      showNotification(msg, 'success');
    } catch (error) {
      console.error('[saveFaceRecord] 保存失敗:', error);
      showNotification(window.I18N ? window.I18N.t('notify.saveFailed') : '保存失敗，請重試', 'error');
    }
  }
});
