/* ================================================
   疾病模態視窗模組 (Modal & Disease Form)
   ================================================ */

defineAppMethods({
  /**
   * 設置疾病記錄模態視窗
   */
  setupDiseaseModal() {
    const modal = $('#disease-modal');
    const overlay = $('#modal-overlay');
    const closeBtn = document.querySelector('.modal__close');
    const cancelBtn = $('#modal-cancel-btn');
    const saveBtn = $('#modal-save-btn');

    if (overlay) {
      overlay.addEventListener('click', () => this.closeDiseaseModal());
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeDiseaseModal());
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.closeDiseaseModal());
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        if (this.currentSystemId === 'body') {
          this.saveBodyOperation();
        } else if (this.currentSystemId === 'face') {
          if (this.isFaceBatchModal) {
            this.saveFaceBatchRecords();
          } else {
            this.saveFaceRecord();
          }
        } else {
          this.saveDiseaseAnnotation();
        }
      });
    }

    // 監聽按 Escape 關閉模態
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.getAttribute('aria-hidden') === 'false') {
        this.closeDiseaseModal();
      }
    });
  },

  /**
   * 初始化疾病表單以加載特定系統的疾病
   * @param {string} systemId - 系統 ID (eye 或 teeth)
   */
  initializeDiseaseForm(systemId) {
    const formContainer = $('#disease-form-container');
    if (!formContainer) return;

    // 如果表單不存在，創建新的
    if (!this.diseaseForm) {
      this.diseaseForm = new DiseaseForm({
        container: formContainer,
        systemId: systemId
      });
    } else {
      // 如果表單已存在，更新系統 ID 並重新加載疾病
      this.diseaseForm.systemId = systemId;
      this.diseaseForm.selectedDiseases = [];
      this.diseaseForm.treatmentNotes = '';

      // 加載新系統的疾病
      this.diseaseForm.loadDiseases(systemId).then(() => {
        return this.diseaseForm.render();
      }).catch(error => {
        console.error('重新加載疾病失敗:', error);
      });
    }
  },

  /**
   * 打開疾病記錄模態視窗
   * @param {object} position - 點擊位置
   * @param {object} [presetStructure=null] - 預先指定的結構資訊（例如來自牙位圖）
   */
  async openDiseaseModal(position, presetStructure = null) {
    const modal = $('#disease-modal');
    if (!modal) return;

    // 預設為新增模式（editRecord 會在呼叫後再設為編輯 ID）
    this.editingAnnotationId = null;
    this.currentClickPosition = position;

    // 所有系統均改用 SVG 結構圖，無 presetStructure 時不開啟模態
    if (!presetStructure) {
      return;
    }

    // 衛教教學模式下點擊結構僅顯示白話衛教卡，不彈出病歷輸入視窗
    if (this.appMode === 'education' && typeof this.showEducationDetail === 'function') {
      this.showEducationDetail(this.currentSystemId, presetStructure);
      return;
    }

    const structureInfo = presetStructure;

    // 設置位置資訊
    const locationDiv = $('#modal-location');
    if (locationDiv) {
      let locationText = '';

      // 牙齒系統特定的顯示格式
      if (this.currentSystemId === 'teeth' || this.currentSystemId === 'primary_teeth') {
        const displayName = (window.I18N && window.I18N.lang() === 'en' && structureInfo.nameEn)
          ? structureInfo.nameEn
          : structureInfo.name;
        locationText = `
          <div class="tooth-info">
            <p class="tooth-info__main">
              <strong>${escapeHtml(displayName)}</strong>
              ${structureInfo.fdi ? `<span class="fdi-badge">FDI: ${escapeHtml(structureInfo.fdi)}</span>` : ''}
            </p>
          </div>
        `;
      }
      // 眼睛系統特定的顯示格式
      else if (this.currentSystemId === 'eye') {
        const displayName = (window.I18N && window.I18N.lang() === 'en' && structureInfo.nameEn)
          ? structureInfo.nameEn
          : structureInfo.name;
        const sideText = structureInfo.side === 'left'
          ? (window.I18N ? window.I18N.t('modal.sideLeftEye') : '左眼')
          : (window.I18N ? window.I18N.t('modal.sideRightEye') : '右眼');
        const typeLabel = window.I18N ? window.I18N.t('modal.structureType') : '結構類型: ';
        locationText = `
          <div class="eye-structure-info">
            <p class="structure-info__main">
              <strong>${escapeHtml(displayName)}</strong>
              <span class="side-badge">${escapeHtml(sideText)}</span>
            </p>
            <p class="structure-info__type">
              ${escapeHtml(typeLabel)}${escapeHtml(structureInfo.type)}
            </p>
          </div>
        `;
      }
      // 身體系統特定的顯示格式
      else if (this.currentSystemId === 'body') {
        const displayName = (window.I18N && window.I18N.lang() === 'en' && structureInfo.name_en)
          ? structureInfo.name_en
          : structureInfo.name;
        const sideText = structureInfo.side === 'left'
          ? (window.I18N ? window.I18N.t('modal.sideLeft') : '左側')
          : structureInfo.side === 'right'
          ? (window.I18N ? window.I18N.t('modal.sideRight') : '右側')
          : (window.I18N ? window.I18N.t('modal.sideMid') : '中線');
        locationText = `
          <div class="body-region-info">
            <p class="structure-info__main">
              <strong>${escapeHtml(displayName)}</strong>
              <span class="side-badge">${escapeHtml(sideText)}</span>
            </p>
            ${structureInfo.id ? `<p class="structure-info__type">${escapeHtml(structureInfo.id)}</p>` : ''}
          </div>
        `;
      }

      locationDiv.innerHTML = locationText;
    }

    // 保存結構資訊供後續使用 [修改變數名]
    if (this.currentSystemId === 'teeth' || this.currentSystemId === 'primary_teeth') {
      this.currentToothInfo = structureInfo;
    } else if (this.currentSystemId === 'eye') {
      this.currentEyeStructure = structureInfo;
    } else if (this.currentSystemId === 'body') {
      this.currentBodyRegion = structureInfo;
    }

    // 設置模態視窗標題
    const modalTitle = document.getElementById('modal-title');
    if (modalTitle) {
      if (this.currentSystemId === 'body') {
        modalTitle.textContent = window.I18N ? window.I18N.t('modal.recordOperation') : '記錄操作/治療';
      } else if (this.currentSystemId === 'face') {
        modalTitle.textContent = window.I18N ? window.I18N.t('modal.recordFace') : '記錄臉部處置';
      } else if (this.currentSystemId === 'teeth' || this.currentSystemId === 'primary_teeth') {
        modalTitle.textContent = window.I18N ? window.I18N.t('modal.addDiseaseRecord') : '新增疾病記錄';
      } else if (this.currentSystemId === 'eye') {
        modalTitle.textContent = window.I18N ? window.I18N.t('modal.addEyeInfo') : '新增眼睛結構信息';
      }
    }

    // 初始化或更新表單（身體使用操作表單、臉部使用臉部速記表單、其他使用疾病表單）
    const formContainer = $('#disease-form-container');
    const operationFormContainer = $('#body-operation-form-container');
    const faceFormContainer = $('#face-procedure-form-container');

    if (this.currentSystemId === 'face') {
      if (formContainer) formContainer.innerHTML = '';
      if (operationFormContainer) operationFormContainer.innerHTML = '';
      if (locationDiv) locationDiv.innerHTML = '';
      if (faceFormContainer && this.faceProcedureForm && structureInfo) {
        faceFormContainer.innerHTML = this.faceProcedureForm.generateFormHTML(structureInfo, { mode: this.currentFaceMode || 'aesthetic' });
        this.faceProcedureForm.bindEvents();
      }
    } else if (this.currentSystemId === 'body') {
      if (faceFormContainer) faceFormContainer.innerHTML = '';
      // 身體系統 - 生成操作表單
      if (structureInfo) {
        const operationFormHTML = this.bodyOperationForm.generateFormHTML(structureInfo);
        if (operationFormContainer) {
          operationFormContainer.innerHTML = operationFormHTML;
        }
        if (formContainer) {
          formContainer.innerHTML = ''; // 清空疾病表單容器
        }

        // 設置表單事件監聽
        this.bodyOperationForm.setupSideButtonListeners();
        this.bodyOperationForm.setupCharacterCounter();
      }
    } else {
      if (faceFormContainer) faceFormContainer.innerHTML = '';
      // 其他系統 - 使用疾病表單
      if (operationFormContainer) {
        operationFormContainer.innerHTML = ''; // 清空操作表單容器
      }

      // 將 primary_teeth 系統轉換為 teeth（它們使用相同的疾病列表）
      const diseaseSystemId = this.currentSystemId === 'primary_teeth' ? 'teeth' : this.currentSystemId;

      if (formContainer && !this.diseaseForm) {
        // 載入疾病資料並初始化表單（使用正確的系統 ID）
        this.diseaseForm = new DiseaseForm({
          container: formContainer,
          systemId: diseaseSystemId,
          diseaseData: this.anatomicalSystems
        });
        // 等待表單渲染完成
        await this.diseaseForm.render();
      } else if (this.diseaseForm) {
        // 確保使用正確的系統 ID，然後重新渲染表單
        if (this.diseaseForm.systemId !== diseaseSystemId) {
          this.diseaseForm.systemId = diseaseSystemId;
          this.diseaseForm.diseases = [];
          await this.diseaseForm.loadDiseases(diseaseSystemId);
        }
        await this.diseaseForm.render();
      }
      if (this.diseaseForm && typeof this.diseaseForm.updateLanguageDisplay === 'function') {
        this.diseaseForm.updateLanguageDisplay();
      }
    }

    // 顯示模態視窗和背景覆蓋
    const overlay = $('#modal-overlay');
    if (overlay) {
      overlay.classList.add('visible');
    }
    modal.setAttribute('aria-hidden', 'false');

    // 保存當前位置
    this.currentClickPosition = position;
  },

  /**
   * 關閉疾病記錄模態視窗
   */
  closeDiseaseModal() {
    const modal = $('#disease-modal');
    const overlay = $('#modal-overlay');

    // 在隱藏模態視窗前，清除焦點以避免 aria-hidden 衝突
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }

    if (modal) {
      modal.setAttribute('aria-hidden', 'true');
    }

    if (overlay) {
      overlay.classList.remove('visible');
    }

    this.editingAnnotationId = null;
    this.isFaceBatchModal = false;
  },

  /**
   * 開啟既有病歷的編輯視窗
   * @param {string} annotationId - 標註唯一識別碼
   */
  async editRecord(annotationId) {
    if (!annotationId || !this.recordManager) return;
    const all = this.recordManager.getAllAnnotations();
    const record = all.find(r => r.annotationId === annotationId);
    if (!record) return;

    const normSys = RecordManager.resolveSystem ? RecordManager.resolveSystem(record) : RecordManager.normalizeSystem(record.system);
    let presetStructure = null;

    if (normSys === 'face') {
      const targetMode = (typeof FaceMap !== 'undefined' && typeof FaceMap.resolveFaceMode === 'function')
        ? FaceMap.resolveFaceMode(record)
        : (record.faceMode || 'aesthetic');
      if (this.currentFaceMode !== targetMode && typeof this.handleFaceModeChange === 'function') {
        this.handleFaceModeChange(targetMode);
      }
      this.isFaceBatchModal = false;
      const regId = record.faceRegionId;
      const meta = (typeof FaceMap !== 'undefined' && FaceMap.REGION_MAP && FaceMap.REGION_MAP[regId]) || {};
      presetStructure = {
        id: regId,
        nameZh: record.locationName || meta.nameZh || regId,
        nameEn: record.locationNameEn || meta.nameEn || '',
        name: record.locationName || meta.nameZh || regId,
        name_en: record.locationNameEn || meta.nameEn || '',
        side: record.side || meta.side || 'mid',
        pair: null
      };
    } else if (normSys === 'body') {
      const regionId = (typeof AnatomyMapping !== 'undefined' && AnatomyMapping.resolveBody)
        ? (AnatomyMapping.resolveBody(record) || record.bodyRegionId || record.bodyPart)
        : (record.bodyRegionId || record.bodyPart);
      presetStructure = {
        id: regionId,
        name: record.locationName || (this.getBodySubregionNameZh ? this.getBodySubregionNameZh(regionId) : regionId) || regionId,
        name_en: record.locationNameEn || (this.getBodySubregionNameEn ? this.getBodySubregionNameEn(regionId) : '') || '',
        side: record.side || 'mid',
        confidence: record.detectionConfidence || 1.0
      };
    } else if (normSys === 'eye') {
      const resolved = (typeof AnatomyMapping !== 'undefined' && AnatomyMapping.resolveEye)
        ? AnatomyMapping.resolveEye(record)
        : { key: record.structureType || record.structureId, side: record.side || 'right' };
      presetStructure = {
        name: record.locationName || resolved.key || '',
        nameEn: record.locationNameEn || '',
        structureId: record.structureId || '',
        type: record.structureType || resolved.key || '',
        side: record.side || resolved.side || 'right',
        confidence: record.detectionConfidence || 1.0,
        fromLabel: record.fromLabel || false,
        source: record.source || 'eye-diagram'
      };
    } else {
      presetStructure = {
        name: record.locationName || '',
        nameEn: record.locationNameEn || '',
        fdi: record.fdiNumber || record.fdi || null,
        number: record.universalNumber || null,
        type: record.toothType || null,
        quadrant: record.quadrant || null,
        confidence: record.detectionConfidence || 1.0,
        manualSelection: record.manualSelection || false,
        source: record.source || 'odontogram'
      };
    }

    await this.openDiseaseModal(record.position || { x: 0, y: 0 }, presetStructure);
    this.editingAnnotationId = record.annotationId;

    const modalTitle = document.getElementById('modal-title');
    if (modalTitle) {
      modalTitle.textContent = window.I18N ? window.I18N.t('modal.editRecord') : '編輯病歷記錄';
    }

    if (normSys === 'face') {
      if (this.faceProcedureForm && typeof this.faceProcedureForm.setFormData === 'function') {
        this.faceProcedureForm.setFormData(record);
      }
    } else if (normSys === 'body') {
      if (this.bodyOperationForm && typeof this.bodyOperationForm.setFormData === 'function') {
        this.bodyOperationForm.setFormData(record);
      }
    } else if (this.diseaseForm && typeof this.diseaseForm.setFormData === 'function') {
      this.diseaseForm.setFormData({
        diseases: record.diseases || [],
        treatmentNotes: record.treatmentNotes || '',
        toothSurfaces: record.toothSurfaces || []
      });
    }
  },

  /**
   * 獲取位置的人類可讀名稱
   * @param {object} position - 點擊位置
   * @returns {string} 位置名稱
   */
  getLocationName(position) {
    if (!position) return '';
    return `位置: (${Math.round(position.x)}, ${Math.round(position.y)})`;
  },

  /**
   * 保存疾病標註
   */
  async saveDiseaseAnnotation() {
    // 收集表單資料
    if (!this.diseaseForm) {
      console.error('[saveDiseaseAnnotation] 表單未初始化');
      showNotification(window.I18N ? window.I18N.t('notify.formNotInit') : '表單未初始化', 'error');
      return;
    }

    const formData = this.diseaseForm.getFormData();

    // 驗證是否選擇了疾病
    if (!formData.diseases || formData.diseases.length === 0) {
      console.warn('[saveDiseaseAnnotation] 未選擇疾病');
      showNotification(window.I18N ? window.I18N.t('notify.selectDisease') : '請選擇至少一種疾病', 'warning');
      return;
    }

    // 根據系統類型構建標註對象
    let annotation;

    if (this.currentSystemId === 'eye') {
      // 眼睛系統的標註對象
      if (!this.currentEyeStructure) {
        console.error('[saveDiseaseAnnotation] 眼睛系統缺少結構信息');
        showNotification(window.I18N ? window.I18N.t('notify.selectEyeStructure') : '請先選擇眼睛結構', 'warning');
        return;
      }

      const side = this.currentEyeStructure.side;
      const sidePrefix = side === 'right' ? '右眼' : side === 'left' ? '左眼' : '';
      const rawName = this.currentEyeStructure.name || '';
      const cleanName = rawName.replace(/^(左眼|右眼)\s*/, '');
      const locationName = sidePrefix ? `${sidePrefix} ${cleanName}` : cleanName;

      annotation = {
        annotationId: generateUUID(),
        system: 'eye',
        position: this.currentClickPosition || { x: 0, y: 0 },

        // 眼睛結構資訊
        locationName: locationName,
        locationNameEn: this.currentEyeStructure.nameEn,
        structureId: this.currentEyeStructure.structureId,
        structureType: this.currentEyeStructure.type,
        side: this.currentEyeStructure.side,
        source: this.currentEyeStructure.source || 'eye-diagram',

        // 檢測元數據
        detectionConfidence: this.currentEyeStructure.confidence || 1.0,
        fromLabel: this.currentEyeStructure.fromLabel || false,

        // 疾病和療程
        diseases: formData.diseases,
        treatmentNotes: formData.treatmentNotes,

        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    } else {
      // 牙齒系統的標註對象
      annotation = {
        annotationId: generateUUID(),
        system: 'teeth',
        position: this.currentClickPosition || null,

        // 使用檢測到的牙齒資訊
        locationName: this.currentToothInfo ? this.currentToothInfo.name :
                      (this.currentClickPosition ? this.getLocationName(this.currentClickPosition) : ''),
        locationNameEn: this.currentToothInfo ? this.currentToothInfo.nameEn : '',

        // 編號系統
        fdiNumber: this.currentToothInfo ? this.currentToothInfo.fdi : null,
        universalNumber: this.currentToothInfo ? this.currentToothInfo.number : null,

        // 牙齒資訊
        toothType: this.currentToothInfo ? this.currentToothInfo.type : null,
        quadrant: this.currentToothInfo ? this.currentToothInfo.quadrant : null,

        // 檢測元數據
        detectionConfidence: this.currentToothInfo ? this.currentToothInfo.confidence : null,
        manualSelection: this.currentToothInfo ? (this.currentToothInfo.manualSelection || false) : false,
        source: this.currentToothInfo ? (this.currentToothInfo.source || null) : null,

        // 疾病和療程
        diseases: formData.diseases,
        treatmentNotes: formData.treatmentNotes,

        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    }

    try {
      const isEditing = Boolean(this.editingAnnotationId);

      if (isEditing) {
        this.recordManager.updateAnnotation(this.editingAnnotationId, {
          diseases: formData.diseases,
          treatmentNotes: formData.treatmentNotes,
          toothSurfaces: formData.toothSurfaces || undefined,
          updatedAt: new Date().toISOString()
        });
      } else {
        if (formData.toothSurfaces && formData.toothSurfaces.length > 0) {
          annotation.toothSurfaces = formData.toothSurfaces;
        }
        // 保存到記錄管理器
        this.recordManager.addAnnotation(this.currentSystemId, annotation);

        // 添加視覺標註到圖像（僅非牙齒系統，牙齒系統改由牙位圖標示）
        if (this.currentSystemId !== 'teeth' && this.currentSystemId !== 'primary_teeth') {
          const system = this.anatomicalSystems.systems.find(
            s => s.id === this.currentSystemId
          );

          this.annotator.addAnnotation({
            ...annotation,
            color: system?.color || '#ff0000'
          });
        } else {
          this.annotator.annotations.push(annotation);
        }
      }

      // 關閉模態並重新加載病例列表（使用分組功能）
      this.closeDiseaseModal();
      if (this.refreshOdontogramRecords) {
        this.refreshOdontogramRecords();
      }
      if (this.refreshEyeDiagramRecords) {
        this.refreshEyeDiagramRecords();
      }
      await this.loadAndDisplayRecords();
      if (this.recordStatistics) {
        this.recordStatistics.updateDisplay();
      }
      if (typeof this.notifyHostChange === 'function') {
        this.notifyHostChange();
      }

      // 顯示成功提示
      if (isEditing) {
        showNotification(window.I18N ? window.I18N.t('notify.updateSuccess') : '病歷記錄已更新', 'success');
      } else if (this.currentSystemId === 'eye') {
        showNotification(window.I18N ? window.I18N.t('notify.eyeSaveSuccess') : '眼睛病例已成功保存', 'success');
      } else {
        showNotification(window.I18N ? window.I18N.t('notify.saveSuccess') : '疾病記錄已保存', 'success');
      }
    } catch (error) {
      console.error('[saveDiseaseAnnotation] 保存失敗:', error);
      showNotification(window.I18N ? window.I18N.t('notify.saveFailed') : '保存失敗，請重試', 'error');
    }
  },

});
