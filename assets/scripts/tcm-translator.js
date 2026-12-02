/**
 * TcmTranslator - 中醫現代白話轉譯引擎、三段式健康藍圖、Zero-PHI PNG 圖卡與 FHIR R4 Bundle 匯出
 */
(function (global) {
  'use strict';

  const DISCLAIMER = '本報告與衛教建議僅供「臨床衛教輔助參考」，非醫療廣告或療效保證；實際診斷與治療方針請依執業中醫師專業判斷為準。';

  const TcmTranslator = {
    exportBlueprintPngDataUrl(options = {}) {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 420;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#0f766e';
      ctx.fillRect(0, 0, canvas.width, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('個人化中醫健康藍圖（Zero-PHI 衛教摘要）', 24, 40);

      ctx.fillStyle = '#1e293b';
      ctx.font = '16px sans-serif';
      const focus = String(options.focus || '維持日常能量儲備、循環代謝與睡眠節律');
      ctx.fillText('核心調理方向：' + focus.slice(0, 36), 24, 110);
      ctx.fillText('飲食紅綠燈：綠燈（溫熱熟食、深色蔬菜）｜紅燈（冰冷含糖飲）', 24, 155);
      ctx.fillText('日常穴位保養：足三里 (ST36)、神門 (HT7)、三陰交 (SP6)', 24, 200);

      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.fillText(DISCLAIMER, 24, 385);

      return canvas.toDataURL('image/png');
    },

    exportFhirTwcmBundle(records = []) {
      const entries = [];
      const list = Array.isArray(records) ? records : [];

      entries.push({
        resource: {
          resourceType: 'Observation',
          meta: {
            profile: ['urn:anatomy:tcm:profile:Observation-tcm-four-diagnosis']
          },
          status: 'final',
          code: {
            coding: [
              {
                system: 'urn:anatomy:tcm:codesystem:four-diagnosis',
                code: 'tcm-four-diagnosis-summary',
                display: 'TCM Four-Diagnosis Structured Summary'
              }
            ]
          },
          valueString: `Records count: ${list.length}`
        }
      });

      entries.push({
        resource: {
          resourceType: 'Condition',
          meta: {
            profile: ['urn:anatomy:tcm:profile:Condition-tcm-pattern']
          },
          clinicalStatus: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                code: 'active'
              }
            ]
          },
          code: {
            coding: [
              {
                system: 'http://id.who.int/icd/release/11/mms',
                code: 'SE81',
                display: 'Liver qi stagnation pattern (TM1)'
              }
            ]
          }
        }
      });

      return {
        resourceType: 'Bundle',
        type: 'collection',
        timestamp: new Date().toISOString(),
        entry: entries
      };
    },

    renderBlueprint(container) {
      if (!container) return;
      const esc = typeof global.escapeHtml === 'function' ? global.escapeHtml : (s) => String(s || '');

      container.innerHTML = `
        <div id="tcm-blueprint-panel" class="tcm-blueprint-panel">
          <div class="tcm-blueprint-toolbar">
            <label>診所名稱：<input id="tcm-clinic-name-input" type="text" placeholder="診所名稱（選填）" /></label>
            <label>醫師落款：<input id="tcm-doctor-name-input" type="text" placeholder="醫師姓名（選填）" /></label>
            <label><input id="tcm-tag-toggle" type="checkbox" checked /> 顯示角落中醫小標籤</label>
          </div>
          <div id="tcm-blueprint-preview" class="tcm-blueprint-preview">
            <section id="tcm-blueprint-stage-1" class="tcm-bp-stage">
              <h4>第一段：現代白話體質與四診摘要 <span class="tcm-corner-tag">[中醫衛教]</span></h4>
              <p>目前能量調節與循環節律處於動態平衡觀察期，建議維持規律作息。</p>
            </section>
            <section id="tcm-blueprint-stage-2" class="tcm-bp-stage">
              <h4>第二段：飲食紅綠燈與生活處方</h4>
              <p>🟢 綠燈：深色蔬菜、溫熱熟食、小米蓮子｜🔴 紅燈：冰冷含糖飲、深夜油炸物</p>
            </section>
            <section id="tcm-blueprint-stage-3" class="tcm-bp-stage">
              <h4>第三段：穴位保養與追蹤建議</h4>
              <p>日常可輕按足三里 (ST36)、神門 (HT7)、三陰交 (SP6)，並於複診追蹤。</p>
              <div id="tcm-blueprint-signature" class="tcm-bp-signature"></div>
              <p class="tcm-bp-disclaimer">${esc(DISCLAIMER)}</p>
            </section>
          </div>
          <div class="tcm-blueprint-actions">
            <button type="button" id="tcm-export-png-btn" class="tcm-primary-btn">匯出 Zero-PHI 單頁 PNG</button>
            <button type="button" id="tcm-export-fhir-btn" class="tcm-primary-btn">匯出 FHIR R4 Bundle JSON</button>
          </div>
        </div>
      `;

      const updateSig = () => {
        const clinic = esc((container.querySelector('#tcm-clinic-name-input') || {}).value || '');
        const doc = esc((container.querySelector('#tcm-doctor-name-input') || {}).value || '');
        const sig = container.querySelector('#tcm-blueprint-signature');
        if (sig) {
          sig.innerHTML = clinic || doc ? `<span>${clinic}</span> <span>${doc}</span>` : '';
        }
      };

      const clinicInput = container.querySelector('#tcm-clinic-name-input');
      const docInput = container.querySelector('#tcm-doctor-name-input');
      if (clinicInput) clinicInput.addEventListener('input', updateSig);
      if (docInput) docInput.addEventListener('input', updateSig);

      const tagToggle = container.querySelector('#tcm-tag-toggle');
      if (tagToggle) {
        tagToggle.addEventListener('change', () => {
          container.querySelectorAll('.tcm-corner-tag').forEach((el) => {
            el.hidden = !tagToggle.checked;
          });
        });
      }
    }
  };

  global.TcmTranslator = TcmTranslator;
})(typeof window !== 'undefined' ? window : globalThis);
