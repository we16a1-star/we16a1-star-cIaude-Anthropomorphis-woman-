// PC 介面等比縮放（body.style.zoom）與全介面 7 段字級控制（--story-font-scale）
// 自 app.js 抽離，保留完全一致的 localStorage 鍵名與行為。

export const WEB_UI_ZOOM_KEY = 'claude_novel_web_ui_zoom_v1';
export const WEB_UI_ZOOM_AUTO_KEY = 'claude_novel_web_ui_zoom_auto_v1';
export const WEB_UI_ZOOM_MIN = 0.7;
export const WEB_UI_ZOOM_MAX = 1.6;
export const WEB_UI_ZOOM_STEP = 0.05;
export const WEB_UI_ZOOM_BASE_WIDTH = 1280;
export const WEB_UI_ZOOM_BASE_HEIGHT = 820;

export const STORY_TEXT_SIZE_KEY = 'claude_novel_story_text_size_v1';
export const STORY_TEXT_SIZES = Object.freeze(['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl']);
export const STORY_TEXT_SCALES = Object.freeze({
  xs: 0.85,
  s: 0.925,
  m: 1,
  l: 1.15,
  xl: 1.35,
  xxl: 1.6,
  xxxl: 2,
});

export function computeAutoUiZoom(width, height) {
  const w = Number(width) > 0 ? Number(width) : (window.innerWidth || WEB_UI_ZOOM_BASE_WIDTH);
  const h = Number(height) > 0 ? Number(height) : (window.innerHeight || WEB_UI_ZOOM_BASE_HEIGHT);
  const raw = Math.min(w / WEB_UI_ZOOM_BASE_WIDTH, h / WEB_UI_ZOOM_BASE_HEIGHT);
  return Math.round(Math.min(WEB_UI_ZOOM_MAX, Math.max(WEB_UI_ZOOM_MIN, raw)) * 20) / 20;
}

export function createUiScaleController({ $, uiText } = {}) {
  const getById = typeof $ === 'function' ? $ : (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const translate = typeof uiText === 'function' ? uiText : (s) => s;

  let webUiZoomAuto = (() => {
    try { return localStorage.getItem(WEB_UI_ZOOM_AUTO_KEY) !== 'off'; } catch { return true; }
  })();

  let webUiZoom = (() => {
    try {
      const stored = localStorage.getItem(WEB_UI_ZOOM_KEY);
      if (stored !== null) {
        const value = Number(stored);
        if (Number.isFinite(value)) return Math.min(WEB_UI_ZOOM_MAX, Math.max(WEB_UI_ZOOM_MIN, value));
      }
    } catch {}
    return 1;
  })();

  let storyTextSize = (() => {
    try {
      const stored = localStorage.getItem(STORY_TEXT_SIZE_KEY);
      return STORY_TEXT_SIZES.includes(stored) ? stored : 'm';
    } catch {
      return 'm';
    }
  })();

  function applyWebUiZoom() {
    if (webUiZoomAuto) webUiZoom = computeAutoUiZoom();
    webUiZoom = Math.round(Math.min(WEB_UI_ZOOM_MAX, Math.max(WEB_UI_ZOOM_MIN, webUiZoom)) * 20) / 20;
    document.body.style.zoom = String(webUiZoom);
    requestAnimationFrame(() => {
      try { window.dispatchEvent(new Event('resize')); } catch {}
    });
    try { localStorage.setItem(WEB_UI_ZOOM_KEY, String(webUiZoom)); } catch {}
    const label = getById('storyTextQuickSizeLabel');
    if (label) {
      label.textContent = (webUiZoomAuto ? `${translate('自動')} ` : '') + Math.round(webUiZoom * 100) + '%';
      const hint = translate(webUiZoomAuto ? '依視窗大小自動縮放；點一下改為手動 100%' : '點一下恢復自動縮放');
      label.setAttribute('title', hint);
      label.setAttribute('aria-label', hint);
      label.dataset.auto = webUiZoomAuto ? 'on' : 'off';
    }
    const atMin = webUiZoom <= WEB_UI_ZOOM_MIN + 0.001;
    const atMax = webUiZoom >= WEB_UI_ZOOM_MAX - 0.001;
    for (const [id, off] of [['storyTextShrinkQuickBtn', atMin], ['storyTextGrowQuickBtn', atMax]]) {
      const btn = getById(id);
      if (!btn) continue;
      btn.setAttribute('aria-disabled', off ? 'true' : 'false');
      btn.style.opacity = off ? '.35' : '';
      btn.style.cursor = off ? 'not-allowed' : '';
    }
  }

  function stepWebUiZoom(direction) {
    webUiZoomAuto = false;
    try { localStorage.setItem(WEB_UI_ZOOM_AUTO_KEY, 'off'); } catch {}
    webUiZoom = Math.round((webUiZoom + direction * WEB_UI_ZOOM_STEP) * 20) / 20;
    applyWebUiZoom();
  }

  function setWebUiZoomAuto(on) {
    webUiZoomAuto = on !== false;
    try { localStorage.setItem(WEB_UI_ZOOM_AUTO_KEY, webUiZoomAuto ? 'on' : 'off'); } catch {}
    webUiZoom = computeAutoUiZoom();
    applyWebUiZoom();
  }

  function resetWebUiZoom() {
    if (webUiZoomAuto) {
      webUiZoomAuto = false;
      try { localStorage.setItem(WEB_UI_ZOOM_AUTO_KEY, 'off'); } catch {}
      webUiZoom = 1;
      applyWebUiZoom();
      return;
    }
    setWebUiZoomAuto(true);
  }

  let webUiZoomAutoTimer = 0;
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      if (!webUiZoomAuto) return;
      clearTimeout(webUiZoomAutoTimer);
      webUiZoomAutoTimer = setTimeout(() => {
        if (!webUiZoomAuto) return;
        if (computeAutoUiZoom() !== webUiZoom) applyWebUiZoom();
      }, 120);
    });
  }

  function storyTextSizeAtMin() { return STORY_TEXT_SIZES.indexOf(storyTextSize) <= 0; }
  function storyTextSizeAtMax() { return STORY_TEXT_SIZES.indexOf(storyTextSize) >= STORY_TEXT_SIZES.length - 1; }

  function syncStoryTextSizeButtons() {
    const pairs = [['storyTextShrinkBtn', storyTextSizeAtMin()], ['storyTextGrowBtn', storyTextSizeAtMax()]];
    for (const [id, off] of pairs) {
      const btn = getById(id);
      if (!btn) continue;
      btn.setAttribute('aria-disabled', off ? 'true' : 'false');
      btn.style.opacity = off ? '.35' : '';
      btn.style.cursor = off ? 'not-allowed' : '';
    }
  }

  function applyStoryTextSize() {
    const scale = STORY_TEXT_SCALES[storyTextSize] || 1;
    document.documentElement.style.setProperty('--story-font-scale', String(scale));
    try { localStorage.setItem(STORY_TEXT_SIZE_KEY, storyTextSize); } catch {}
    const label = getById('storyTextSizeLabel');
    if (label) label.textContent = Math.round(scale * 100) + '%';
    syncStoryTextSizeButtons();
  }

  function stepStoryTextSize(direction) {
    const index = STORY_TEXT_SIZES.indexOf(storyTextSize);
    if ((direction < 0 && storyTextSizeAtMin()) || (direction > 0 && storyTextSizeAtMax())) return;
    const next = Math.max(0, Math.min(STORY_TEXT_SIZES.length - 1, index + direction));
    if (next === index) return;
    storyTextSize = STORY_TEXT_SIZES[next];
    applyStoryTextSize();
  }

  function resetStoryTextSize() {
    storyTextSize = 'm';
    applyStoryTextSize();
  }

  applyWebUiZoom();
  applyStoryTextSize();

  return {
    getWebUiZoom: () => webUiZoom,
    isWebUiZoomAuto: () => webUiZoomAuto,
    getStoryTextSize: () => storyTextSize,
    applyWebUiZoom,
    stepWebUiZoom,
    setWebUiZoomAuto,
    resetWebUiZoom,
    applyStoryTextSize,
    stepStoryTextSize,
    resetStoryTextSize,
    syncStoryTextSizeButtons,
  };
}
