/**
 * stage-cast-overlay.js — 多角色同台立繪舞台疊層（防遮擋、發話聚光燈與快捷互動）
 *
 * 設計重點：
 * 1. 於 #tab-story .vn-stage 內自動在 #storyPortrait 兩側配置最多 3 名同時啟用的夥伴立繪，
 *    嚴格避開 #dialogueText、#choices、#vnQuickBar 與 .game-hud。
 * 2. 透過 Equality Guard 與獨立局部 MutationObserver，只關注 #tab-story 狀態、#characterCardsBar
 *    與 #dialogueName / #dialogueText，完全不產生無限重繪迴圈。
 * 3. 純函式 resolveCompanionPortrait / computeStageSlots / detectSpeakingCharacter
 *    不依賴 DOM，可直接於 Node 測試環境匯入驗證。
 */

import { getPartnerAvatarUrl } from './steins-phone.js';

/**
 * 解析夥伴卡片應顯示的立繪或頭像來源（優先取卡片自訂圖，否則對應 AI 娘立繪庫）。
 * @param {object} card
 * @returns {string}
 */
export function resolveCompanionPortrait(card = {}) {
  const safeScheme = /^(data:image\/|assets\/|https?:\/\/|\/|\.)/i;
  const raw = String(card?.avatar || '').trim();
  if (raw && safeScheme.test(raw)) {
    return raw;
  }
  const byName = String(getPartnerAvatarUrl(card?.name || '') || '').trim();
  return byName && safeScheme.test(byName) ? byName : '';
}

/**
 * 依同台夥伴清單與視窗寬度計算左右分側站位槽（最多 3 席；窄螢幕收斂為 1 席）。
 * @param {Array<object>} companions
 * @param {number} viewportWidth
 * @returns {Array<{id:string,name:string,avatarUrl:string,mood:string,affinity:number,side:string,leftPct:number,scale:number,zIndex:number}>}
 */
export function computeStageSlots(companions = [], viewportWidth = 1280) {
  const list = (Array.isArray(companions) ? companions : [])
    .filter((c) => c && String(c.name || '').trim())
    .map((c, idx) => ({
      id: String(c.id || `slot_${idx}_${c.name}`),
      name: String(c.name).trim(),
      avatarUrl: resolveCompanionPortrait(c),
      mood: String(c.mood || '').trim(),
      affinity: Number.isFinite(Number(c.affinity)) ? Number(c.affinity) : 50,
    }))
    .filter((c) => Boolean(c.avatarUrl));

  if (!list.length) return [];

  const narrow = Number(viewportWidth) > 0 && Number(viewportWidth) < 720;
  const presets = narrow
    ? [{ side: 'left', leftPct: 14, scale: 0.88, zIndex: 13 }]
    : list.length === 1
      ? [{ side: 'left', leftPct: 12.5, scale: 0.94, zIndex: 14 }]
      : list.length === 2
        ? [
            { side: 'left', leftPct: 11.5, scale: 0.95, zIndex: 14 },
            { side: 'right', leftPct: 89, scale: 0.94, zIndex: 13 },
          ]
        : [
            { side: 'left', leftPct: 11, scale: 0.95, zIndex: 14 },
            { side: 'right', leftPct: 89, scale: 0.94, zIndex: 13 },
            { side: 'far-left', leftPct: 24.5, scale: 0.85, zIndex: 12 },
          ];

  return list.slice(0, presets.length).map((item, idx) => ({
    ...item,
    ...presets[idx],
  }));
}

/**
 * 從目前說話者欄與對話文字開頭比對正在發話的角色名稱。
 * @param {string} dialogueName
 * @param {string} dialogueText
 * @param {Array<string>} castNames
 * @returns {string}
 */
export function detectSpeakingCharacter(dialogueName = '', dialogueText = '', castNames = []) {
  const names = (Array.isArray(castNames) ? castNames : []).map((n) => String(n || '').trim()).filter(Boolean);
  const rawName = String(dialogueName || '').trim();
  const rawText = String(dialogueText || '').trim();

  if (rawName) {
    const exact = names.find((n) => n === rawName);
    if (exact) return exact;
    const partial = names.find((n) => rawName.includes(n) || n.includes(rawName));
    if (partial) return partial;
  }

  const head = rawText.slice(0, 48);
  const prefixMatch = head.match(/^([^\s：:「『【\n]{1,18})\s*[：:「]/);
  const prefixName = prefixMatch ? prefixMatch[1].trim() : '';
  if (prefixName) {
    const exact = names.find((n) => n === prefixName || prefixName.includes(n));
    if (exact) return exact;
  }

  return rawName;
}

let activeController = null;
let observers = [];
let lastRenderSignature = '';
let lastComputedSlots = [];
let openPopoverId = '';
let messengerTimer = 0;

function readActiveCompanionsFromUi() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return [];
  const mainName = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  const metaMap = window.__multiCharStudio?.store?.readMeta?.() || {};
  const phoneOn = window.__steinsPhone?.isEnabled?.() !== false;
  const chips = [...document.querySelectorAll('#characterCardsBar .card-chip')];
  const companions = [];

  chips.forEach((chip, idx) => {
    const box = chip.querySelector('input[type="checkbox"]');
    if (!(chip.classList.contains('active') || box?.checked)) return;
    const name = (chip.querySelector('span')?.textContent || '').trim();
    if (!name || name === mainName) return;
    const avatar = chip.querySelector('img.card-chip-avatar')?.getAttribute('src') || '';
    const meta = metaMap[name] || Object.values(metaMap).find((m) => m?.name === name) || {};
    companions.push({
      id: `cast_${idx}_${name}`,
      name,
      avatar,
      mood: phoneOn ? (meta.worldlineMood || '') : '',
      affinity: Number.isFinite(Number(meta.affinity)) ? Number(meta.affinity) : 50,
    });
  });

  return companions;
}

function shouldHideStageCast() {
  if (typeof document === 'undefined') return true;
  const tab = document.getElementById('tab-story');
  if (!tab || tab.hidden || !tab.classList.contains('active')) return true;
  if (tab.classList.contains('story-empty') || tab.classList.contains('g43-story-opening')) return true;
  if (document.querySelector('#storyExitScreen:not([hidden]), #gameOverScreen:not([hidden]), #anthropicLetterScreen:not([hidden])')) {
    return true;
  }
  const cg = document.getElementById('bundledStoryCg');
  if (cg && !cg.hidden && cg.getAttribute('src')) return true;
  return false;
}

function ensureStageLayer() {
  if (typeof document === 'undefined') return null;
  const stage = document.querySelector('#tab-story .vn-stage');
  if (!stage) return null;
  let layer = document.getElementById('stageCastLayer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'stageCastLayer';
    layer.className = 'stage-cast-layer';
    layer.setAttribute('aria-label', '同台夥伴立繪層');
    layer.hidden = true;
    const mainPortrait = document.getElementById('storyPortrait');
    if (mainPortrait && mainPortrait.parentNode === stage) {
      stage.insertBefore(layer, mainPortrait);
    } else {
      stage.appendChild(layer);
    }
  }
  return layer;
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openMessengerFor(name) {
  if (typeof window === 'undefined') return;
  window.__pcDeviceOS?.open?.('messenger');
  if (messengerTimer) clearTimeout(messengerTimer);
  messengerTimer = setTimeout(() => {
    messengerTimer = 0;
    const btns = [...document.querySelectorAll('#pcContactList .pc-contact-btn')];
    const target = btns.find((b) => (b.dataset.contact || b.textContent || '').includes(name));
    target?.click();
  }, 40);
}

function updateSpeakerHighlight() {
  if (typeof document === 'undefined') return '';
  const layer = document.getElementById('stageCastLayer');
  const dName = document.getElementById('dialogueName')?.textContent || '';
  const dText = document.getElementById('dialogueText')?.textContent || '';
  const castNames = lastComputedSlots.map((s) => s.name);
  const speaker = detectSpeakingCharacter(dName, dText, castNames);

  if (layer && !layer.hidden) {
    const anyCastSpeaking = castNames.includes(speaker);
    layer.querySelectorAll('.stage-cast-slot').forEach((slotEl) => {
      const slotName = slotEl.dataset.charName || '';
      const isSpeaking = speaker && slotName === speaker;
      const isListening = Boolean(speaker && slotName !== speaker && (anyCastSpeaking || speaker !== slotName));
      slotEl.classList.toggle('is-speaking', Boolean(isSpeaking));
      slotEl.classList.toggle('is-listening', Boolean(!isSpeaking && isListening));
    });
  }
  return speaker;
}

function bindSlotInteractions(layer) {
  const phoneEnabled = (typeof window !== 'undefined' ? window.__steinsPhone?.isEnabled?.() : true) !== false;
  layer.querySelectorAll('.stage-cast-slot').forEach((slotEl) => {
    const btn = slotEl.querySelector('.stage-cast-avatar-btn');
    const name = slotEl.dataset.charName || '';
    const slotId = slotEl.dataset.slotId || '';
    if (btn) {
      btn.onclick = (e) => {
        e.stopPropagation();
        openPopoverId = openPopoverId === slotId ? '' : slotId;
        layer.querySelectorAll('.stage-cast-slot').forEach((s) => {
          const pop = s.querySelector('.stage-cast-popover');
          const open = openPopoverId && s.dataset.slotId === openPopoverId;
          s.classList.toggle('has-popover', Boolean(open));
          if (pop) pop.hidden = !open;
        });
      };
    }

    slotEl.querySelector('[data-sc-act="msg"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopoverId = '';
      openMessengerFor(name);
    });

    const dialBtn = slotEl.querySelector('[data-sc-act="call"]');
    if (dialBtn) {
      dialBtn.hidden = !phoneEnabled;
      dialBtn.onclick = (e) => {
        e.stopPropagation();
        openPopoverId = '';
        if (window.__steinsPhone?.isEnabled?.() !== false) {
          window.__steinsPhone?.dialPartner?.(name);
        }
      };
    }

    slotEl.querySelector('[data-sc-act="cast"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopoverId = '';
      window.__multiCharStudio?.open?.('cast');
    });
  });
}

export function refreshStageCast() {
  if (typeof document === 'undefined') return [];
  const layer = ensureStageLayer();
  if (!layer) return [];

  if (shouldHideStageCast()) {
    if (!layer.hidden) layer.hidden = true;
    lastComputedSlots = [];
    lastRenderSignature = '';
    return [];
  }

  const companions = readActiveCompanionsFromUi();
  const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
  const slots = computeStageSlots(companions, vw);
  lastComputedSlots = slots;

  if (!slots.length) {
    if (!layer.hidden) layer.hidden = true;
    if (lastRenderSignature !== '') {
      layer.innerHTML = '';
      lastRenderSignature = '';
    }
    return [];
  }

  if (layer.hidden) layer.hidden = false;
  const phoneEnabled = window.__steinsPhone?.isEnabled?.() !== false;
  const sig = JSON.stringify({
    phoneEnabled,
    slots: slots.map((s) => [s.id, s.name, s.avatarUrl, s.mood, s.affinity, s.leftPct, s.scale]),
  });

  if (sig !== lastRenderSignature) {
    lastRenderSignature = sig;
    layer.innerHTML = slots
      .map((s) => `
        <div class="stage-cast-slot stage-cast-${escapeHtml(s.side)}"
             data-slot-id="${escapeHtml(s.id)}"
             data-char-name="${escapeHtml(s.name)}"
             style="left:${s.leftPct}%; z-index:${s.zIndex}; --sc-scale:${s.scale};">
          <button type="button" class="stage-cast-avatar-btn" title="點擊與 ${escapeHtml(s.name)} 互動">
            <img class="stage-cast-img" src="${escapeHtml(s.avatarUrl)}" alt="${escapeHtml(s.name)}同台立繪" draggable="false">
            <span class="stage-cast-badge">
              <strong>${escapeHtml(s.name)}</strong>
              ${s.mood ? `<em>${escapeHtml(s.mood)}</em>` : `<small>♥ ${s.affinity}</small>`}
            </span>
          </button>
          <div class="stage-cast-popover" hidden>
            <button type="button" data-sc-act="msg">💬 傳訊</button>
            <button type="button" data-sc-act="call"${phoneEnabled ? '' : ' hidden'}>📞 撥號</button>
            <button type="button" data-sc-act="cast">🎭 角色管理</button>
          </div>
        </div>
      `)
      .join('');
    bindSlotInteractions(layer);
  }

  updateSpeakerHighlight();
  return slots;
}

function registerStageCastPlugin() {
  const reg = typeof window !== 'undefined' ? window.__claudePlugins : null;
  if (!reg || typeof reg.register !== 'function') return;
  if (reg.get?.('stage-cast-overlay')) return;
  reg.register(
    {
      id: 'stage-cast-overlay',
      name: '多角色同台立繪演出層',
      nameEn: 'Multi-Cast Stage Overlay',
      version: '1.0.0',
      builtin: false,
      category: 'presentation',
      description: '自動在故事舞台兩側顯示同台夥伴立繪，並依說話者高亮聚焦。',
      hooks: {
        onLine() {
          refreshStageCast();
        },
        onScene() {
          refreshStageCast();
        },
      },
    },
    { silent: true },
  );
}

export function destroyStageCastOverlay() {
  if (messengerTimer) {
    clearTimeout(messengerTimer);
    messengerTimer = 0;
  }
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  observers.forEach((o) => {
    try { o.disconnect(); } catch {}
  });
  observers = [];
  lastRenderSignature = '';
  lastComputedSlots = [];
  openPopoverId = '';
}

export function initStageCastOverlay() {
  if (typeof document === 'undefined') return;
  destroyStageCastOverlay();
  activeController = new AbortController();
  const { signal } = activeController;

  registerStageCastPlugin();
  refreshStageCast();

  if (typeof window !== 'undefined') {
    window.addEventListener('multi-char:cast-changed', () => refreshStageCast(), { signal });
    window.addEventListener('phone:action-impact', () => refreshStageCast(), { signal });
    window.addEventListener('phone:toggle-changed', () => refreshStageCast(), { signal });
    window.addEventListener('resize', () => refreshStageCast(), { signal });
  }

  document.addEventListener(
    'click',
    () => {
      if (!openPopoverId) return;
      openPopoverId = '';
      const layer = document.getElementById('stageCastLayer');
      layer?.querySelectorAll('.stage-cast-slot').forEach((s) => {
        s.classList.remove('has-popover');
        const pop = s.querySelector('.stage-cast-popover');
        if (pop) pop.hidden = true;
      });
    },
    { signal },
  );

  if (typeof MutationObserver === 'function') {
    const tab = document.getElementById('tab-story');
    if (tab) {
      const tabObs = new MutationObserver(() => refreshStageCast());
      tabObs.observe(tab, { attributes: true, attributeFilter: ['class', 'hidden'] });
      observers.push(tabObs);
    }

    const dName = document.getElementById('dialogueName');
    const dText = document.getElementById('dialogueText');
    const spObs = new MutationObserver(() => updateSpeakerHighlight());
    if (dName) spObs.observe(dName, { childList: true, characterData: true, subtree: true });
    if (dText) spObs.observe(dText, { childList: true, characterData: true, subtree: true });
    if (dName || dText) observers.push(spObs);

    const bar = document.getElementById('characterCardsBar');
    if (bar) {
      const barObs = new MutationObserver(() => refreshStageCast());
      barObs.observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['checked', 'style', 'class'] });
      observers.push(barObs);
    }

    const bodyObs = new MutationObserver(() => registerStageCastPlugin());
    bodyObs.observe(document.body || document.documentElement, { childList: true });
    observers.push(bodyObs);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStageCastOverlay, { once: true });
  } else {
    initStageCastOverlay();
  }
}

if (typeof window !== 'undefined') {
  window.__stageCastOverlay = {
    refresh: refreshStageCast,
    getSlots: () => [...lastComputedSlots],
    getActiveSpeaker: () => updateSpeakerHighlight(),
    destroy: destroyStageCastOverlay,
  };
}
