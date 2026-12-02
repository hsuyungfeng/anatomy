/* ================================================
   病歷管理與匯出模組 (Records Management)
   ================================================ */

defineAppMethods({
  /**
   * 更新病歷列表顯示
   * @param {string} systemId - 系統 ID
   */
  updateRecordList(systemId) {
    return this.loadAndDisplayRecords();
  },

  /**
   * 導出病歷
   * @param {string} format - 格式
   */
  exportRecord(format) {
    try {
      this.recordManager.downloadRecord(format);
      showNotification(window.I18N ? window.I18N.t('notify.exportSuccess', { format: format.toUpperCase() }) : `已導出 ${format.toUpperCase()} 格式`, 'success');
    } catch (error) {
      console.error('導出失敗:', error);
      showNotification(window.I18N ? window.I18N.t('notify.exportFailed') : '導出失敗', 'error');
    }
  },

  /**
   * 清空病歷
   */
  async clearRecords() {
    if (!this.recordManager) return;
    const res = await this.recordManager.clearAll();
    if (!res || (typeof res === 'object' && (res.ok === false || res.mediaCleared === false))) {
      showNotification('清空失敗：舌象照片未能清除，病歷已保留', 'error');
      return;
    }
    this.loadAnnotations(this.currentSystemId);
    await this.loadAndDisplayRecords();
    if (this.recordStatistics) {
      this.recordStatistics.updateDisplay();
    }
    showNotification(window.I18N ? window.I18N.t('notify.clearAllSuccess') : '已清空所有病歷', 'info');
  },

  /**
   * 處理病歷標籤頁切換
   * @param {Event} e - 事件
   */
  handleRecordTabClick(e) {
    const tab = e.currentTarget;
    const tabName = tab.dataset.tab;

    // 更新標籤頁 UI
    $$('.record-tab').forEach(t => t.classList.remove('record-tab--active'));
    tab.classList.add('record-tab--active');

    // 更新面板 UI
    $$('.record-panel').forEach(p => p.classList.remove('record-panel--active'));
    const panelId = tab.getAttribute('aria-controls');
    const panel = $(`#${panelId}`);
    if (panel) {
      panel.classList.add('record-panel--active');
    }

    // 如果切換到統計標籤，更新統計數據
    if (tabName === 'statistics' && this.recordStatistics) {
      this.recordStatistics.updateDisplay();
    }
  },

  /**
   * 按結構位置對病例進行分組
   * @param {Array} records - 所有病例記錄
   * @returns {Array} 分組後的病例組 (依降序排列)
   */
  groupRecordsByStructure(records) {
    const grouped = {};

    // 按 structureId 分組
    records.forEach(record => {
      // 區分身體、牙齒和眼睛系統
      let groupKey = '';
      let structureId = '';
      let structureName = '';
      let structureSide = '';

      if (record.faceRegionId) {
        groupKey = `${record.faceRegionId}-${record.side || ''}`;
        structureId = record.faceRegionId;
        structureName = record.locationName || record.faceRegionId;
        structureSide = record.side;
      } else if (record.bodyRegionId || record.bodyPart) {
        // 身體系統：按 bodyRegionId/bodyPart 和 side 分組
        const regionId = record.bodyRegionId || record.bodyPart;
        groupKey = `${regionId}-${record.side || ''}`;
        structureId = regionId;
        structureName = record.locationName || record.nameZh || (this.getChineseBodyRegionName ? this.getChineseBodyRegionName(record.bodyPart, record.side) : record.bodyPart);
        structureSide = record.side;
      } else if (record.fdiNumber) {
        // 牙齒系統：按 FDI 編號分組
        groupKey = record.fdiNumber || record.locationName;
        structureId = groupKey;
        structureName = record.locationName;
        structureSide = 'tooth';
      } else if (record.structureId) {
        // 眼睛系統：按 structureId 分組
        groupKey = record.structureId;
        structureId = record.structureId;
        structureName = record.locationName;
        structureSide = record.side;
      } else {
        // 其他系統：按 locationName 分組
        groupKey = record.locationName;
        structureId = groupKey;
        structureName = record.locationName;
        structureSide = 'other';
      }

      const recordSystem = (typeof RecordManager !== 'undefined' && RecordManager.resolveSystem)
        ? RecordManager.resolveSystem(record)
        : (record.system ? (typeof RecordManager !== 'undefined' ? RecordManager.normalizeSystem(record.system) : record.system) : 'unknown');

      if (!grouped[groupKey]) {
        grouped[groupKey] = {
          structureId,
          structureName,
          structureSide,
          system: recordSystem,
          records: []
        };
      } else if (grouped[groupKey].system === 'unknown' && recordSystem !== 'unknown') {
        grouped[groupKey].system = recordSystem;
      }

      grouped[groupKey].records.push(record);
    });

    // 每組內按時間排序（最新在前）
    Object.values(grouped).forEach(group => {
      group.records.sort((a, b) => {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
    });

    // 轉換為陣列並依據最新記錄排序
    const groupedArray = Object.values(grouped);
    groupedArray.sort((a, b) => {
      const latestA = new Date(a.records[0].createdAt || 0);
      const latestB = new Date(b.records[0].createdAt || 0);
      return latestB - latestA;
    });

    return groupedArray;
  },

  /**
   * 格式化 ISO 時間戳為可讀格式
   * @param {string} isoString - ISO 格式的時間戳 (如 "2026-01-15T10:30:45.000Z")
   * @returns {string} 格式化後的時間字符串 (如 "2026-01-15 10:30:45")
   */
  formatTimestamp(isoString) {
    if (!isoString) {
      return window.I18N ? window.I18N.t('time.unknown') : '時間不明';
    }
    try {
      const date = new Date(isoString);

      if (isNaN(date.getTime())) {
        return window.I18N ? window.I18N.t('time.unknown') : '時間不明';
      }

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    } catch (error) {
      console.error('[formatTimestamp] 格式化失敗:', error);
      return window.I18N ? window.I18N.t('time.unknown') : '時間不明';
    }
  },

  /**
   * 根據 structureId 確定眼睛側別 (供舊記錄修復使用)
   * @param {string} structureId - 結構唯一標識符
   * @returns {string} 'left', 'right', 或 'bilateral'
   */
  getStructureSide(structureId) {
    if (!structureId) return 'bilateral';
    if (typeof AnatomyMapping !== 'undefined' && AnatomyMapping.resolveEye) {
      const resolved = AnatomyMapping.resolveEye({ structureId });
      if (resolved && resolved.side) return resolved.side;
    }
    if (structureId.startsWith('left-eye')) return 'left';
    if (structureId.startsWith('right-eye')) return 'right';
    return 'bilateral';
  },

  /**
   * 修復舊格式的醫療記錄
   * @param {Array} records - 原始記錄陣列
   * @returns {Array} 修復後的記錄陣列
   */
  fixLegacyRecords(records) {
    return records.map(record => {
      // 修復疾病數據格式
      if (Array.isArray(record.diseases) && record.diseases.length > 0) {
        // 如果疾病是陣列，取第一項
        const firstDisease = record.diseases[0];
        if (typeof firstDisease === 'object' && !firstDisease.name) {
          // 如果疾病對象結構不完整，嘗試修復
          console.warn('[fixLegacyRecords] 發現不完整的疾病對象:', firstDisease);
        }
      }

      // 修復時間戳格式
      if (!record.timestamp && record.createdAt) {
        record.timestamp = record.createdAt;
      }

      // 確保眼睛系統記錄有 side 信息
      if (record.structureId && !record.side) {
        record.side = this.getStructureSide(record.structureId);
      }

      return record;
    });
  },

  /**
   * 取得側別顯示標籤
   * @param {string} system - 系統 ID (eye, body, teeth 等)
   * @param {string} side - 側別 (left, right, bilateral, mid, center, midline 等)
   * @returns {string} 側別文字
   */
  getSideLabel(system, side) {
    if (!side) return '';
    const normSys = typeof RecordManager !== 'undefined' ? RecordManager.normalizeSystem(system) : system;
    if (normSys === 'eye') {
      if (side === 'left' || side === '左眼') return '左眼';
      if (side === 'right' || side === '右眼') return '右眼';
      if (side === 'bilateral' || side === '雙眼') return '雙眼';
      return '';
    }
    if (normSys === 'body' || normSys === 'face') {
      const isEn = window.I18N && window.I18N.lang() === 'en';
      if (side === 'left' || side === '左側') return isEn ? 'Left (L)' : '左側 (L)';
      if (side === 'right' || side === '右側') return isEn ? 'Right (R)' : '右側 (R)';
      if (['mid', 'center', 'midline', '中線'].includes(side)) return isEn ? 'Midline' : '中線';
      return '';
    }
    return '';
  },

  /**
   * 渲染分組的病例列表
   * @param {Array} groupedRecords - 分組後的病例陣列
   */
  renderGroupedRecords(groupedRecords) {
    const container = document.getElementById('record-list-container');
    if (!container) {
      console.warn('[renderGroupedRecords] 找不到 record-list-container 容器');
      return;
    }

    // 清空現有內容
    container.innerHTML = '';

    if (!groupedRecords || groupedRecords.length === 0) {
      const emptyMsg = window.I18N ? window.I18N.t('list.empty') : '暫無病例記錄';
      container.innerHTML = `<p class="empty-message">${escapeHtml(emptyMsg)}</p>`;
      return;
    }

    // 為每個結構群組創建 HTML
    groupedRecords.forEach(group => {
      const groupDiv = document.createElement('div');
      groupDiv.className = 'record-group';

      // 群組標題
      const headerDiv = document.createElement('h4');
      headerDiv.className = 'record-group__header';

      const sideText = this.getSideLabel(group.system, group.structureSide);
      const structName = group.structureName || '';
      const alreadyHasSide = Boolean(sideText && structName.includes(sideText));
      const sideClass = (group.structureSide === 'right' || group.structureSide === 'left' || group.structureSide === 'mid')
        ? ` structure-location--${group.structureSide}`
        : '';
      const sideBadge = (sideText && !alreadyHasSide) ? `<span class="structure-location${sideClass}">${escapeHtml(sideText)}</span>` : '';

      headerDiv.innerHTML = `
        <span class="structure-name">${escapeHtml(structName)}</span>
        ${sideBadge}
      `;
      groupDiv.appendChild(headerDiv);

      // 記錄項目容器
      const itemsDiv = document.createElement('div');
      itemsDiv.className = 'record-group__items';

      // 為每筆記錄創建項目
      group.records.forEach((record) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'record-item';
        if (record.annotationId) {
          itemDiv.dataset.annotationId = record.annotationId;
        }
        itemDiv.dataset.system = group.system;

        const timestamp = this.formatTimestamp(record.createdAt || record.timestamp);

        // 每筆記錄的標題：不要再顯示位置名稱，只顯示時間與側別（如果跟群組的側別不同才顯示）
        const recordSideLabel = this.getSideLabel(group.system, record.side);
        const showSide = recordSideLabel && record.side !== group.structureSide;
        const sideBadge = showSide ? ` <span class="record-item__side">(${escapeHtml(recordSideLabel)})</span>` : '';

        const locateLabel = window.I18N ? window.I18N.t('record.locate') : '在圖上定位';
        const editLabel = window.I18N ? window.I18N.t('record.edit') : '編輯';
        const deleteLabel = window.I18N ? window.I18N.t('record.delete') : '刪除';

        let html = `
          <div class="record-item__header-row">
            <div class="record-item__title">⏰ ${escapeHtml(timestamp)}${sideBadge}</div>
            <div class="record-item__actions">
              <button type="button" class="record-action-btn record-action-btn--locate" title="${escapeHtml(locateLabel)}" aria-label="${escapeHtml(locateLabel)}">
                <i class="fas fa-crosshairs"></i>
              </button>
              ${record.annotationId ? `
                <button type="button" class="record-action-btn record-action-btn--edit" title="${escapeHtml(editLabel)}" aria-label="${escapeHtml(editLabel)}">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="record-action-btn record-action-btn--delete" title="${escapeHtml(deleteLabel)}" aria-label="${escapeHtml(deleteLabel)}">
                  <i class="fas fa-trash-alt"></i>
                </button>
              ` : ''}
            </div>
          </div>
        `;

        // 處理疾病信息或操作類型
        if (record.operationType) {
          // 身體／臉部系統處置記錄
          const opKeyMap = {
            'injection': 'face.typeInjection',
            'laser': 'face.typeLaser',
            'thread': 'face.typeThread',
            'derm': 'face.typeDerm',
            'surgery': 'body.typeSurgery',
            'therapy': 'body.typeTreatment',
            'procedure': 'body.typeProcedure',
            'examination': 'body.typeExam',
            'medication': 'body.typeMedication',
            'other': 'body.typeOther'
          };
          const opKey = opKeyMap[record.operationType];
          const operationName = (opKey && window.I18N) ? window.I18N.t(opKey) : record.operationType;
          const shortTagBadge = record.shortTag ? ` <span class="record-item__short-tag">${escapeHtml(record.shortTag)}</span>` : '';
          html += `<div class="record-item__disease">🏥 ${escapeHtml(operationName)}${shortTagBadge}</div>`;
          if (record.description) {
            html += `<div class="record-item__description">📋 ${escapeHtml(record.description)}</div>`;
          }
        } else if (record.diseases && Array.isArray(record.diseases)) {
          // 牙齒和眼睛系統疾病記錄
          if (record.diseases.length > 0) {
            const isEn = window.I18N && window.I18N.lang() === 'en';
            const diseaseParts = record.diseases.map(disease => {
              if (typeof disease === 'object' && disease.name) {
                const name = (isEn && disease.nameEn) ? disease.nameEn : disease.name;
                const code = disease.icd10 || disease.id || '';
                return code ? `${escapeHtml(name)} (${escapeHtml(code)})` : escapeHtml(name);
              }
              return typeof disease === 'string' ? escapeHtml(disease) : '';
            }).filter(Boolean);
            if (diseaseParts.length > 0) {
              const surfacesText = (Array.isArray(record.toothSurfaces) && record.toothSurfaces.length > 0)
                ? ` <span class="record-item__surfaces">[${escapeHtml(record.toothSurfaces.join('/'))}]</span>`
                : '';
              html += `<div class="record-item__disease">🏥 ${diseaseParts.join(isEn ? ', ' : '、')}${surfacesText}</div>`;
            }
          }
        }

        // 顯示備註（疾病系統使用 treatmentNotes，操作系統使用 notes）
        const notes = record.treatmentNotes || record.notes || '';
        if (notes) {
          html += `<div class="record-item__notes">📝 ${escapeHtml(notes)}</div>`;
        }

        itemDiv.innerHTML = html;

        // 點擊卡片主體或定位按鈕 → 在左側解剖圖反向高亮該結構
        itemDiv.addEventListener('click', () => {
          this.highlightRecordOnDiagram(record);
        });

        const locateBtn = itemDiv.querySelector('.record-action-btn--locate');
        if (locateBtn) {
          locateBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.highlightRecordOnDiagram(record);
          });
        }

        const editBtn = itemDiv.querySelector('.record-action-btn--edit');
        if (editBtn && record.annotationId) {
          editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof this.editRecord === 'function') {
              this.editRecord(record.annotationId);
            }
          });
        }

        const deleteBtn = itemDiv.querySelector('.record-action-btn--delete');
        if (deleteBtn && record.annotationId) {
          deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteRecordItem(record.annotationId);
          });
        }

        itemsDiv.appendChild(itemDiv);
      });

      groupDiv.appendChild(itemsDiv);
      container.appendChild(groupDiv);
    });

  },

  /**
   * 反向高亮：點擊右側病歷項目時在左側 SVG 解剖圖定位並閃爍提示
   * @param {object} record - 病歷標註物件
   */
  async highlightRecordOnDiagram(record) {
    if (!record) return;
    const normSys = RecordManager.resolveSystem ? RecordManager.resolveSystem(record) : RecordManager.normalizeSystem(record.system);
    let targetEl = null;

    if (normSys === 'teeth') {
      const fdi = Number(record.fdiNumber || record.fdi);
      if (!fdi) return;
      const isPrimary = fdi >= 51;
      const neededType = isPrimary ? 'primary' : 'permanent';
      if ((isPrimary && this.currentSystemId !== 'primary_teeth') || (!isPrimary && this.currentSystemId !== 'teeth')) {
        if (typeof this.handleTeethTypeChange === 'function') {
          this.handleTeethTypeChange(neededType);
        }
      }
      if (this.odontogram && typeof this.odontogram.select === 'function') {
        this.odontogram.select(fdi, { silent: true });
        targetEl = document.querySelector(`#odontogram-view .tooth[data-fdi="${fdi}"]`);
      }
    } else if (normSys === 'eye') {
      const resolved = (typeof AnatomyMapping !== 'undefined' && AnatomyMapping.resolveEye)
        ? AnatomyMapping.resolveEye(record)
        : { key: record.structureType || record.structureId, side: record.side };
      if (resolved.side && resolved.side !== this.selectedEye && (resolved.side === 'left' || resolved.side === 'right')) {
        if (typeof this.switchEyeSide === 'function') {
          this.switchEyeSide(resolved.side);
        }
      }
      if (resolved.key && this.eyeDiagram && typeof this.eyeDiagram.select === 'function') {
        this.eyeDiagram.select(resolved.key, { silent: true });
        targetEl = document.querySelector(`#eye-diagram-view [data-structure="${resolved.key}"]`);
      }
    } else if (normSys === 'body') {
      const regionId = (typeof AnatomyMapping !== 'undefined' && AnatomyMapping.resolveBody)
        ? (AnatomyMapping.resolveBody(record) || record.bodyRegionId || record.bodyPart)
        : (record.bodyRegionId || record.bodyPart);
      if (regionId && this.bodyMap && typeof this.bodyMap.select === 'function') {
        this.bodyMap.select(regionId, undefined, { silent: true });
        targetEl = document.querySelector(`#body-map-view .region[data-region="${regionId}"]`);
      }
    } else if (normSys === 'face') {
      const neededFaceMode = (typeof FaceMap !== 'undefined' && typeof FaceMap.resolveFaceMode === 'function')
        ? FaceMap.resolveFaceMode(record)
        : (record.faceMode || 'aesthetic');
      if (this.currentFaceMode !== neededFaceMode && typeof this.handleFaceModeChange === 'function') {
        this.handleFaceModeChange(neededFaceMode);
      }
      const regionId = record.faceRegionId;
      if (regionId && this.faceMap && typeof this.faceMap.select === 'function') {
        this.faceMap.select(regionId, { silent: true });
        targetEl = document.querySelector(`#face-map-view .face-region[data-region="${regionId}"]`);
      }
    }

    if (targetEl) {
      targetEl.classList.remove('is-flash-highlight');
      void targetEl.getBoundingClientRect();
      targetEl.classList.add('is-flash-highlight');
      setTimeout(() => targetEl.classList.remove('is-flash-highlight'), 1200);
    }
  },

  /**
   * 刪除單筆病歷記錄並刷新介面
   * @param {string} annotationId - 標註 ID
   */
  async deleteRecordItem(annotationId) {
    if (!annotationId || !this.recordManager) return;
    const deleted = this.recordManager.deleteAnnotation(annotationId);
    if (!deleted) return;

    if (typeof this.refreshOdontogramRecords === 'function') this.refreshOdontogramRecords();
    if (typeof this.refreshEyeDiagramRecords === 'function') this.refreshEyeDiagramRecords();
    if (typeof this.refreshBodyMapRecords === 'function') this.refreshBodyMapRecords();
    if (typeof this.refreshFaceMapRecords === 'function') this.refreshFaceMapRecords();
    await this.loadAndDisplayRecords();
    if (this.recordStatistics) {
      this.recordStatistics.updateDisplay();
    }
    if (typeof this.notifyHostChange === 'function') {
      this.notifyHostChange();
    }
    showNotification(window.I18N ? window.I18N.t('notify.deleteSuccess') : '已刪除該筆病歷', 'info');
  },

  /**
   * 保存醫療記錄（委派給 RecordManager）
   * @param {object} record - 醫療記錄
   * @returns {boolean} 是否成功
   */
  saveMedicalRecord(record) {
    return this.recordManager ? this.recordManager.addAnnotation(record.system, record) : false;
  },

  /**
   * 加載醫療記錄（委派給 RecordManager）
   * @returns {Array} 記錄陣列
   */
  loadMedicalRecords() {
    return this.recordManager ? this.recordManager.getAllAnnotations() : [];
  },

  /**
   * 加載並顯示當前系統的病例記錄
   */
  async loadAndDisplayRecords() {
    try {
      // 加載所有記錄
      let allRecords = this.loadMedicalRecords();

      if (!allRecords || allRecords.length === 0) {
        const container = document.getElementById('record-list-container');
        if (container) {
          const emptyMsg = window.I18N ? window.I18N.t('list.empty') : '暫無病例記錄';
          container.innerHTML = `<p class="empty-message">${escapeHtml(emptyMsg)}</p>`;
        }
        return;
      }

      // 修復舊格式的記錄
      allRecords = this.fixLegacyRecords(allRecords);

      // 重新保存修復後的記錄
      if (this.recordManager) {
        this.recordManager.replaceAllAnnotations(allRecords);
      }

      // 按當前系統過濾記錄（只顯示該系統的記錄）
      let records = this.filterRecordsBySystem(allRecords, this.currentSystemId);

      if (!records || records.length === 0) {
        const container = document.getElementById('record-list-container');
        if (container) {
          let systemKey = 'teeth';
          if (this.currentSystemId === 'eye') {
            systemKey = 'eye';
          } else if (this.currentSystemId === 'body') {
            systemKey = 'body';
          } else if (this.currentSystemId === 'face') {
            systemKey = 'face';
          } else if (this.currentSystemId === 'teeth' || this.currentSystemId === 'primary_teeth') {
            systemKey = 'teeth';
          }
          const sysName = window.I18N ? window.I18N.t(`system.${systemKey}`) : (this.currentSystemId === 'eye' ? '眼睛' : this.currentSystemId === 'body' ? '身體' : '牙齒');
          const emptySysMsg = window.I18N ? window.I18N.t('list.emptySystem', { system: sysName }) : `暫無${sysName}系統的病例記錄`;
          container.innerHTML = `<p class="empty-message">${escapeHtml(emptySysMsg)}</p>`;
        }
        return;
      }

      // 分組
      const groupedRecords = this.groupRecordsByStructure(records);

      // 渲染
      this.renderGroupedRecords(groupedRecords);
    } catch (error) {
      console.error('[loadAndDisplayRecords] 加載失敗:', error);
      const container = document.getElementById('record-list-container');
      if (container) {
        const failMsg = window.I18N ? window.I18N.t('list.loadFailed') : '病例加載失敗';
        container.innerHTML = `<p class="empty-message">${escapeHtml(failMsg)}</p>`;
      }
    }
  },

  /**
   * 根據系統類型過濾記錄（委派給 RecordManager）
   * @param {Array} records - 所有記錄陣列
   * @param {string} systemId - 系統 ID ('teeth', 'primary_teeth', 'eye', 'body')
   * @returns {Array} 過濾後的記錄陣列
   */
  filterRecordsBySystem(records, systemId) {
    if (!records || !Array.isArray(records)) return [];
    return records.filter(r => RecordManager.matchesSystem(r, systemId));
  },

});
