/**
 * asset-gate.js — 圖片預載與離屏解碼快取閘門
 *
 * Ported from AnimaVN (MIT License, Copyright (c) 2026 JayziLi)
 * Source: frontend/src/debug/vn/assetGate.ts
 *
 * 設計重點：
 * 1. 換圖前先行 `img.decode()`，避免大尺寸背景或立繪掛上 DOM 的瞬間才主執行緒解碼導致淡入跳幀。
 * 2. 維護最多 `DECODED_KEEP = 8` 張的 LRU Image 引用池，防止瀏覽器過早回收位圖。
 * 3. 監聽 `visibilitychange`：視窗最小化或切離分頁時清空已解碼紀錄，回到前景時自動背景重解。
 */

export const DECODED_KEEP = 8;

export function createAssetGate({
  maxDecoded = DECODED_KEEP,
  doc = typeof document !== 'undefined' ? document : null,
  ImageCtor = typeof Image === 'function' ? Image : null,
} = {}) {
  const settled = new Set();
  const inflight = new Map();
  const decoded = new Map();
  const decodes = new Map();
  let hiddenKept = [];
  let hideGen = 0;
  let hooked = false;

  function loadImage(src) {
    const clean = String(src || '').trim();
    if (!clean || settled.has(clean) || !ImageCtor) return Promise.resolve();
    const existing = inflight.get(clean);
    if (existing) return existing;
    const p = new Promise((resolve) => {
      try {
        const img = new ImageCtor();
        const done = () => {
          settled.add(clean);
          inflight.delete(clean);
          resolve();
        };
        img.onload = done;
        img.onerror = done;
        img.src = clean;
        if (img.complete) done();
      } catch {
        settled.add(clean);
        inflight.delete(clean);
        resolve();
      }
    });
    inflight.set(clean, p);
    return p;
  }

  function hookVisibility() {
    if (hooked || !doc || typeof doc.addEventListener !== 'function') return;
    hooked = true;
    doc.addEventListener('visibilitychange', () => {
      if (doc.visibilityState === 'hidden') {
        hideGen += 1;
        if (decoded.size) hiddenKept = [...decoded.keys()];
        decoded.clear();
        decodes.clear();
      } else if (hiddenKept.length) {
        const again = hiddenKept;
        hiddenKept = [];
        for (const s of again) void decodeImage(s);
      }
    });
  }

  function decodeImage(src) {
    const clean = String(src || '').trim();
    if (!clean || !ImageCtor) return Promise.resolve();
    hookVisibility();
    const hit = decoded.get(clean);
    if (hit) {
      decoded.delete(clean);
      decoded.set(clean, hit);
      return Promise.resolve();
    }
    const existing = decodes.get(clean);
    if (existing) return existing;

    const gen = hideGen;
    const p = loadImage(clean)
      .then(() => {
        const img = new ImageCtor();
        img.src = clean;
        if (typeof img.decode === 'function') {
          return img.decode().then(() => img, () => img);
        }
        return img;
      })
      .then((img) => {
        decodes.delete(clean);
        if (gen !== hideGen) return;
        if (decoded.has(clean)) decoded.delete(clean);
        decoded.set(clean, img);
        while (decoded.size > maxDecoded) {
          const oldest = decoded.keys().next().value;
          decoded.delete(oldest);
        }
      })
      .catch(() => {
        decodes.delete(clean);
      });

    decodes.set(clean, p);
    return p;
  }

  return {
    loadImage,
    decodeImage,
    isSettled: (src) => settled.has(String(src || '').trim()),
    isDecoded: (src) => decoded.has(String(src || '').trim()),
    decodedCount: () => decoded.size,
  };
}

const defaultGate = createAssetGate();

export const loadImage = (src) => defaultGate.loadImage(src);
export const decodeImage = (src) => defaultGate.decodeImage(src);
export const isImageDecoded = (src) => defaultGate.isDecoded(src);

if (typeof window !== 'undefined') {
  window.__assetGate = defaultGate;
}
