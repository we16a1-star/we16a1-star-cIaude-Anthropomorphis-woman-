/**
 * model-catalog.js — 前端模型列表自動同步與緩存控制器（獨立於 app.js）
 *
 * 職責：
 * 1. 從本機後端 `GET /api/models` 同步最新對話與生圖模型清單（唯讀中繼資料，0 扣點）。
 * 2. 無破壞性合併進 `#modelSelect` 各供應商 `<optgroup>`，保留目前選取項目與 `#savedCustomModels`。
 * 3. 同步更新 `#apiImageModelPreset` 生圖模型選單，並持久化至 localStorage 供離線啟動立即還原。
 */

export const STORAGE_KEY_MODEL_CATALOG_CACHE = 'claude_novel_model_catalog_cache_v1';
export const STORAGE_KEY_MODEL_CATALOG_AUTO = 'claude_novel_model_catalog_auto_v1';
const AUTO_SYNC_TTL_MS = 30 * 60 * 1000;

const GROUP_MATCHERS = Object.freeze({
  anthropic: /anthropic|claude/i,
  openai: /openai|gpt/i,
  gemini: /gemini|google/i,
  deepseek: /deepseek/i,
  openrouter: /openrouter/i,
  qwen: /qwen|mistral|groq|xai/i,
  mistral: /qwen|mistral|groq|xai/i,
  groq: /qwen|mistral|groq|xai/i,
  xai: /qwen|mistral|groq|xai/i,
});

function resolveApiBase() {
  try {
    const qs = new URLSearchParams(location.search).get('apiBase');
    if (qs) return qs.replace(/\/+$/, '');
    const input = document.getElementById('apiBase')?.value?.trim();
    if (input && /^https?:\/\//i.test(input)) return input.replace(/\/+$/, '');
    return location.protocol === 'file:' ? 'http://127.0.0.1:8787' : location.origin;
  } catch {
    return 'http://127.0.0.1:8787';
  }
}

function buildDesktopHeaders(apiBase) {
  try {
    const token = new URLSearchParams(location.search).get('apiToken');
    if (!token) return {};
    const defaultOrigin = location.protocol === 'file:' ? 'http://127.0.0.1:8787' : location.origin;
    if (new URL(apiBase).origin === new URL(defaultOrigin).origin) {
      return { 'X-Desktop-Token': token };
    }
  } catch {}
  return {};
}

export function getAutoSync(storage = null) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return true;
  try {
    const val = store.getItem(STORAGE_KEY_MODEL_CATALOG_AUTO);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setAutoSync(enabled, storage = null) {
  const next = Boolean(enabled);
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (store) {
    try {
      store.setItem(STORAGE_KEY_MODEL_CATALOG_AUTO, String(next));
    } catch {}
  }
  return next;
}

export function getCachedCatalog(storage = null) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return null;
  try {
    const raw = store.getItem(STORAGE_KEY_MODEL_CATALOG_CACHE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedCatalog(catalog, storage = null) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store || !catalog || typeof catalog !== 'object') return;
  try {
    store.setItem(STORAGE_KEY_MODEL_CATALOG_CACHE, JSON.stringify(catalog));
  } catch {}
}

function findProviderOptgroup(selectEl, provider) {
  const groups = [...selectEl.querySelectorAll('optgroup')].filter((g) => g.id !== 'savedCustomModels');
  const matcher = GROUP_MATCHERS[provider];
  if (matcher) {
    const direct = groups.find((g) => matcher.test(g.label || ''));
    if (direct) return direct;
  }
  const byValue = groups.find((g) => [...g.querySelectorAll('option')].some((o) => o.value.startsWith(`${provider}::`)));
  return byValue || null;
}

/**
 * 將最新對話模型清單無破壞性合併進 `#modelSelect`，保留目前選取項、`#savedCustomModels` 與自訂選項。
 */
export function mergeModelsIntoSelect(selectEl, chatByProvider = {}) {
  if (!selectEl || !chatByProvider || typeof chatByProvider !== 'object') return 0;
  const previousValue = selectEl.value;
  const existingValues = new Set([...selectEl.querySelectorAll('option')].map((o) => o.value));
  const customOpt = [...selectEl.options].find((o) => o.value === 'custom::__custom__') || null;
  const savedGroup = selectEl.querySelector('#savedCustomModels');
  const doc = selectEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) return 0;

  let addedCount = 0;
  for (const [provider, models] of Object.entries(chatByProvider)) {
    if (!Array.isArray(models) || !models.length) continue;
    let group = findProviderOptgroup(selectEl, provider);
    if (!group) {
      group = doc.createElement('optgroup');
      group.label = provider.toUpperCase();
      const anchor = savedGroup || customOpt;
      if (anchor && anchor.parentNode === selectEl) {
        selectEl.insertBefore(group, anchor);
      } else {
        selectEl.appendChild(group);
      }
    }

    for (const item of models) {
      const id = String(item?.id || item || '').trim();
      if (!id) continue;
      const val = `${provider}::${id}`;
      if (existingValues.has(val)) continue;
      existingValues.add(val);
      const opt = doc.createElement('option');
      opt.value = val;
      opt.textContent = String(item?.label || id).trim() || id;
      group.appendChild(opt);
      addedCount += 1;
    }
  }

  if (previousValue && [...selectEl.options].some((o) => o.value === previousValue)) {
    selectEl.value = previousValue;
  }
  return addedCount;
}

function formatSyncSummary(catalog) {
  if (!catalog) return '';
  const sources = catalog.sources && typeof catalog.sources === 'object' ? Object.values(catalog.sources) : [];
  const liveCount = sources.filter((s) => s?.source === 'live').length;
  const totalProviders = sources.length;
  const when = catalog.updatedAt ? new Date(catalog.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  if (liveCount > 0) {
    return `模型目錄已同步（${liveCount}/${totalProviders} 個供應商即時更新${when ? ` · ${when}` : ''}）`;
  }
  return `已載入內建最新精選模型（${totalProviders || 12} 個供應商保底清單${when ? ` · ${when}` : ''}）`;
}

function applyCatalogSnapshot(catalog) {
  if (!catalog || typeof catalog !== 'object') return;
  if (typeof document !== 'undefined') {
    const sel = document.getElementById('modelSelect');
    if (sel && catalog.chat) {
      mergeModelsIntoSelect(sel, catalog.chat);
    }
    const statusEl = document.getElementById('modelCatalogStatus');
    if (statusEl) {
      statusEl.textContent = formatSyncSummary(catalog);
    }
  }
  if (typeof window !== 'undefined') {
    window.__imageGenPlus?.updateModelCatalog?.(catalog.image || {});
    window.__claudeBus?.emit?.('models:updated', {
      updatedAt: catalog.updatedAt || Date.now(),
      sources: catalog.sources || {},
    });
  }
}

let syncInFlight = null;
let syncInFlightForce = false;

export async function syncModelCatalog({
  force = false,
  apiBase = '',
  headers = null,
  fetchImpl = null,
  storage = null,
} = {}) {
  if (syncInFlight) {
    if (!force || syncInFlightForce) return syncInFlight;
    await syncInFlight.catch(() => {});
  }

  const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetcher) return { ok: false, error: '目前環境不支援 fetch' };

  const base = String(apiBase || resolveApiBase()).replace(/\/+$/, '');
  const reqHeaders = headers || buildDesktopHeaders(base);
  const profile = (typeof window !== 'undefined' && typeof window.__claudeRuntime?.getActiveAccountProfile === 'function')
    ? String(window.__claudeRuntime.getActiveAccountProfile() || '').trim()
    : '';
  const profileQs = profile ? `&accountProfile=${encodeURIComponent(profile)}` : '';
  const url = `${base}/api/models?kind=all${force ? '&force=1' : ''}${profileQs}`;

  const statusEl = typeof document !== 'undefined' ? document.getElementById('modelCatalogStatus') : null;
  if (statusEl && force) {
    statusEl.textContent = '正在同步各供應商最新模型列表…';
  }

  syncInFlightForce = Boolean(force);
  syncInFlight = (async () => {
    try {
      const res = await fetcher(url, {
        method: 'GET',
        cache: 'no-store',
        headers: reqHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      saveCachedCatalog(data, storage);
      applyCatalogSnapshot(data);
      return data;
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `模型目錄同步失敗（維持目前清單）：${err?.message || '請確認本機後端連線'}`;
      }
      return { ok: false, error: String(err?.message || err) };
    } finally {
      syncInFlight = null;
      syncInFlightForce = false;
    }
  })();

  return syncInFlight;
}

function mountModelCatalogBar() {
  if (typeof document === 'undefined') return;
  const selectEl = document.getElementById('modelSelect');
  if (!selectEl) return;
  if (document.getElementById('modelCatalogBar')) return;

  const label = selectEl.closest('label') || selectEl;
  const bar = document.createElement('div');
  bar.id = 'modelCatalogBar';
  bar.className = 'model-catalog-bar';
  bar.innerHTML = `
    <div class="model-catalog-actions">
      <button id="refreshApiModelsBtn" type="button">🔄 立即同步最新模型列表</button>
      <label class="model-catalog-auto"><input id="autoSyncModelsToggle" type="checkbox"${getAutoSync() ? ' checked' : ''}><span>自動同步最新模型列表</span></label>
    </div>
    <div id="modelCatalogStatus" class="note" role="status" aria-live="polite"></div>
  `;
  label.insertAdjacentElement('afterend', bar);

  const btn = bar.querySelector('#refreshApiModelsBtn');
  const toggle = bar.querySelector('#autoSyncModelsToggle');

  btn?.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await syncModelCatalog({ force: true });
    } finally {
      btn.disabled = false;
    }
  });

  toggle?.addEventListener('change', () => {
    const enabled = setAutoSync(Boolean(toggle.checked));
    if (enabled) {
      void syncModelCatalog({ force: false });
    }
  });

  const cached = getCachedCatalog();
  if (cached) {
    applyCatalogSnapshot(cached);
  }

  const maybeAutoSync = (delayMs = 0) => {
    if (!getAutoSync()) return;
    const latest = getCachedCatalog();
    if (latest?.updatedAt && (Date.now() - Number(latest.updatedAt)) < AUTO_SYNC_TTL_MS) {
      return;
    }
    setTimeout(() => {
      if (getAutoSync()) void syncModelCatalog({ force: false });
    }, delayMs);
  };

  maybeAutoSync(1200);

  document.querySelector('[data-tab="settings"]')?.addEventListener('click', () => maybeAutoSync(150));
  document.getElementById('refreshAiStatusBtn')?.addEventListener('click', () => maybeAutoSync(250));
  document.getElementById('saveAiAccountBtn')?.addEventListener('click', () => {
    if (getAutoSync()) setTimeout(() => void syncModelCatalog({ force: true }), 400);
  });
  document.getElementById('aiAccounts')?.addEventListener('click', (ev) => {
    if (!getAutoSync()) return;
    if (ev?.target?.closest?.('[data-ai-use]')) {
      setTimeout(() => void syncModelCatalog({ force: true }), 250);
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountModelCatalogBar, { once: true });
  } else {
    mountModelCatalogBar();
  }
}

if (typeof window !== 'undefined') {
  window.__modelCatalog = {
    syncModelCatalog,
    getCachedCatalog,
    setAutoSync,
    getAutoSync,
    mergeModelsIntoSelect,
  };
}
