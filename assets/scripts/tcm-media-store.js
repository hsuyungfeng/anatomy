/**
 * TcmMediaStore - 中醫舌象照片 IndexedDB 儲存與 PHI 防護模組
 * - 離屏 Canvas 重繪剝除 EXIF / GPS 中繼資料
 * - 丟棄原始檔名，僅以隨機 mediaId 索引
 * - IndexedDB 不可用時降級為當次記憶體 ObjectURL (persistable: false)
 */
(function (global) {
  'use strict';

  const DB_NAME = 'anatomy-tcm-media';
  const DB_VERSION = 1;
  const STORE_NAME = 'tonguePhotos';
  const MAX_DIMENSION = 1200;

  const memoryFallback = new Map();
  let isDegraded = false;

  function generateMediaId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return 'tcm-' + global.crypto.randomUUID();
    }
    return 'tcm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function sanitizeCaseGroupId(val) {
    if (typeof val !== 'string') return '';
    return /^[A-Za-z0-9_-]{1,64}$/.test(val) ? val : '';
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'mediaId' });
          store.createIndex('caseGroupId', 'caseGroupId', { unique: false });
          store.createIndex('encounterId', 'encounterId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
    });
  }

  function stripExifViaCanvas(fileOrBlob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(fileOrBlob);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 1;
          let h = img.naturalHeight || img.height || 1;
          if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
            if (w >= h) {
              h = Math.round((h * MAX_DIMENSION) / w);
              w = MAX_DIMENSION;
            } else {
              w = Math.round((w * MAX_DIMENSION) / h);
              h = MAX_DIMENSION;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error('Canvas toBlob failed'));
            },
            'image/webp',
            0.82
          );
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image load failed'));
      };
      img.src = url;
    });
  }

  const TcmMediaStore = {
    get isDegraded() {
      return isDegraded;
    },

    async saveCompressedPhoto(fileOrBlob, meta = {}) {
      const cleanBlob = await stripExifViaCanvas(fileOrBlob);
      const mediaId = generateMediaId();
      const record = {
        mediaId,
        blob: cleanBlob,
        caseGroupId: sanitizeCaseGroupId(meta.caseGroupId || ''),
        encounterId: typeof meta.encounterId === 'string' ? meta.encounterId : '',
        stage: meta.stage === 'followup' ? 'followup' : 'initial',
        createdAt: new Date().toISOString()
      };

      try {
        const db = await openDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
        isDegraded = false;
        return { mediaId, persistable: true, isDegraded: false };
      } catch (err) {
        console.warn('[TcmMediaStore] IndexedDB 寫入失敗，降級為記憶體預覽:', err);
        isDegraded = true;
        const objectUrl = URL.createObjectURL(cleanBlob);
        memoryFallback.set(mediaId, { ...record, objectUrl });
        return { mediaId, objectUrl, persistable: false, isDegraded: true };
      }
    },

    async getPhotoUrl(mediaId) {
      if (memoryFallback.has(mediaId)) {
        return memoryFallback.get(mediaId).objectUrl;
      }
      try {
        const db = await openDb();
        const item = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(mediaId);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        if (item && item.blob) {
          return URL.createObjectURL(item.blob);
        }
        return null;
      } catch (err) {
        console.warn('[TcmMediaStore] getPhotoUrl 失敗:', err);
        return null;
      }
    },

    async listPhotosByCaseGroup(caseGroupId) {
      const safeId = sanitizeCaseGroupId(caseGroupId);
      if (!safeId) return [];
      const results = [];
      memoryFallback.forEach((v) => {
        if (v.caseGroupId === safeId) {
          results.push({ mediaId: v.mediaId, caseGroupId: v.caseGroupId, stage: v.stage, createdAt: v.createdAt });
        }
      });
      try {
        const db = await openDb();
        const rows = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const idx = tx.objectStore(STORE_NAME).index('caseGroupId');
          const req = idx.getAll(safeId);
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        db.close();
        rows.forEach((r) => {
          results.push({ mediaId: r.mediaId, caseGroupId: r.caseGroupId, stage: r.stage, createdAt: r.createdAt });
        });
      } catch (err) {
        console.warn('[TcmMediaStore] listPhotosByCaseGroup 失敗:', err);
      }
      return results;
    },

    async deletePhoto(mediaId) {
      if (memoryFallback.has(mediaId)) {
        const item = memoryFallback.get(mediaId);
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
        memoryFallback.delete(mediaId);
      }
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(mediaId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return true;
    },

    async clearAll() {
      memoryFallback.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      });
      memoryFallback.clear();
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return { ok: true };
    },

    async gcOrphans(validMediaIds = []) {
      const validSet = new Set(validMediaIds);
      const db = await openDb();
      const allKeys = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      const orphans = allKeys.filter((k) => !validSet.has(k));
      if (orphans.length > 0) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          orphans.forEach((k) => store.delete(k));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
      db.close();
      return orphans.length;
    }
  };

  global.TcmMediaStore = TcmMediaStore;
})(typeof window !== 'undefined' ? window : globalThis);
