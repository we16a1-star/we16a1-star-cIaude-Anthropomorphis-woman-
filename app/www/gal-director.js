/**
 * gal-director.js — Galgame 舞台動態演出導演模組
 *
 * 負責：
 *   1. 日期／時段／關係升階 Eyecatch 轉場橫幅（#galEyecatchBanner）
 *   2. 好感度增減浮動提示（#galAffectionFloat）
 *   3. 全角色通用情緒微演出與漫畫符號氣泡（#galEmoteBubble + 立繪動作與輕微震動）
 *   4. 對話等待游標與選項進場動畫節奏（.gal-next-cursor）
 *
 * 全數由即時劇情狀態與 AI 結果驅動，絕不寫死任何角色劇情腳本。
 */

const SLOT_LABELS_ZH = ['清晨', '午後', '夜晚'];
const SLOT_LABELS_EN = ['Morning', 'Afternoon', 'Night'];

export function buildEyecatchPayload(payload = {}, lang = 'zh') {
  const isEn = lang === 'en';
  const charName = String(payload.characterName || 'Claude娘').trim() || 'Claude娘';
  const slotIdx = Math.max(0, Math.min(2, Math.round(Number(payload.clockSlot) || 0)));
  const slotLabel = isEn ? SLOT_LABELS_EN[slotIdx] : SLOT_LABELS_ZH[slotIdx];
  const day = Math.max(1, Math.round(Number(payload.clockDay) || 1));

  if (payload.isOpening) {
    return {
      eyebrow: isEn ? `PROLOGUE · DAY ${day}` : `序章開幕 · 第 ${day} 天`,
      title: charName,
      subtitle: payload.clockEnabled ? slotLabel : (isEn ? 'Library Tale Begins' : '圖書館物語啟程'),
      variant: 'opening'
    };
  }

  const delta = Number(payload.affectionDelta) || 0;
  const stageUp = Boolean(
    payload.stageBefore &&
    payload.stageAfter &&
    payload.stageBefore !== payload.stageAfter &&
    delta >= 0
  );
  if (stageUp) {
    const stageLabel = isEn
      ? (payload.stageTitleEn || payload.stageAfter)
      : (payload.stageTitle || payload.stageAfter);
    return {
      eyebrow: isEn ? 'RELATIONSHIP MILESTONE' : '✦ 關係升階時刻',
      title: `${charName} · ${stageLabel}`,
      subtitle: isEn ? 'A closer bond unfolds' : '彼此的距離更近了一步',
      variant: 'milestone'
    };
  }

  if (payload.clockEnabled) {
    const dayBefore = Math.round(Number(payload.clockDayBefore) || day);
    const slotBefore = Math.round(Number(payload.clockSlotBefore) ?? slotIdx);
    if (day !== dayBefore || slotIdx !== slotBefore) {
      return {
        eyebrow: isEn ? 'TIME PASSES' : '時光流轉',
        title: isEn ? `Day ${day} · ${slotLabel}` : `第 ${day} 天 · ${slotLabel}`,
        subtitle: charName,
        variant: 'clock'
      };
    }
  }

  return null;
}

export function formatAffectionDeltaBadge(delta = 0, stageUp = false, lang = 'zh') {
  const n = Number(delta);
  if (!Number.isFinite(n) || Math.abs(n) < 0.01) return null;
  const isEn = lang === 'en';
  const rounded = Math.round(n * 100) / 100;
  const positive = rounded > 0;
  const numText = Math.abs(rounded) % 1 === 0 ? String(Math.abs(rounded)) : Math.abs(rounded).toFixed(1);
  return {
    positive,
    text: positive ? `+${numText} ♥` : `-${numText}`,
    subText: stageUp ? (isEn ? '✦ Stage Up!' : '✦ 關係升階') : '',
    tone: stageUp ? 'milestone' : (positive ? 'up' : 'down')
  };
}

const EMOTION_CHOREO_MAP = Object.freeze({
  surprised: { motionClass: 'gal-motion-bounce', symbol: '!', tone: 'gold', minIntensityShake: 2 },
  happy:     { motionClass: 'gal-motion-hop',    symbol: '♪', tone: 'warm', minIntensityShake: 99 },
  proud:     { motionClass: 'gal-motion-hop',    symbol: '✦', tone: 'gold', minIntensityShake: 99 },
  shy:       { motionClass: 'gal-motion-sway',   symbol: '///', tone: 'rose', minIntensityShake: 99 },
  tender:    { motionClass: 'gal-motion-sway',   symbol: '♥', tone: 'rose', minIntensityShake: 99 },
  worried:   { motionClass: 'gal-motion-droop',  symbol: '💧', tone: 'cool', minIntensityShake: 99 },
  dizzy:     { motionClass: 'gal-motion-droop',  symbol: '💫', tone: 'cool', minIntensityShake: 99 },
  curious:   { motionClass: 'gal-motion-tilt',   symbol: '?', tone: 'teal', minIntensityShake: 99 },
  focused:   { motionClass: 'gal-motion-tilt',   symbol: '✧', tone: 'teal', minIntensityShake: 99 }
});

export function resolveEmotionChoreography(emotion = 'neutral', intensity = 1) {
  const key = String(emotion || '').trim().toLowerCase();
  const base = EMOTION_CHOREO_MAP[key];
  if (!base) return null;
  const level = Math.max(1, Number(intensity) || 1);
  return {
    emotion: key,
    motionClass: base.motionClass,
    symbol: base.symbol,
    tone: base.tone,
    stageShake: level >= base.minIntensityShake
  };
}

function prefersReducedMotion(win) {
  try {
    return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch (_) {
    return false;
  }
}

export function createGalDirector({
  doc = typeof document !== 'undefined' ? document : null,
  bus = typeof window !== 'undefined' ? window.__claudeBus : null,
  win = typeof window !== 'undefined' ? window : null,
  getUiLanguage = () => (doc?.documentElement?.lang === 'en' ? 'en' : 'zh')
} = {}) {
  if (!doc) return { destroy() {} };

  let eyecatchTimer = 0;
  let floatTimer = 0;
  let emoteTimer = 0;
  let motionTimer = 0;
  let shakeTimer = 0;

  const getStage = () => doc.querySelector('#tab-story .vn-stage') || doc.querySelector('.vn-stage');
  const getPortraitHost = () => {
    const stage = getStage();
    if (!stage) return null;
    return stage.querySelector('#storyPortraitAnimHost:not([hidden]), .story-portrait:not([hidden]), #storyPortraitBox');
  };

  function ensureEl(parent, id, className) {
    if (!parent) return null;
    let el = doc.getElementById(id);
    if (!el) {
      el = doc.createElement('div');
      el.id = id;
      el.className = className;
      el.setAttribute('aria-hidden', 'true');
      parent.appendChild(el);
    } else if (el.parentElement !== parent) {
      parent.appendChild(el);
    }
    return el;
  }

  function showEyecatch(data) {
    const stage = getStage();
    if (!stage || !data) return;
    const banner = ensureEl(stage, 'galEyecatchBanner', 'gal-eyecatch');
    if (!banner) return;
    banner.dataset.variant = data.variant || 'clock';
    banner.innerHTML =
      `<span class="gal-eyecatch-line" aria-hidden="true"></span>` +
      `<div class="gal-eyecatch-core">` +
        `<span class="gal-eyecatch-eyebrow"></span>` +
        `<strong class="gal-eyecatch-title"></strong>` +
        `<span class="gal-eyecatch-sub"></span>` +
      `</div>` +
      `<span class="gal-eyecatch-line" aria-hidden="true"></span>`;
    banner.querySelector('.gal-eyecatch-eyebrow').textContent = data.eyebrow || '';
    banner.querySelector('.gal-eyecatch-title').textContent = data.title || '';
    banner.querySelector('.gal-eyecatch-sub').textContent = data.subtitle || '';
    banner.classList.remove('is-visible');
    void banner.offsetWidth;
    banner.classList.add('is-visible');
    clearTimeout(eyecatchTimer);
    eyecatchTimer = setTimeout(() => {
      banner.classList.remove('is-visible');
    }, 1900);
  }

  function showAffectionFloat(badge) {
    const stage = getStage();
    if (!stage || !badge) return;
    const el = ensureEl(stage, 'galAffectionFloat', 'gal-aff-float');
    if (!el) return;
    el.dataset.tone = badge.tone;
    el.innerHTML = `<span class="gal-aff-main"></span>${badge.subText ? '<span class="gal-aff-sub"></span>' : ''}`;
    el.querySelector('.gal-aff-main').textContent = badge.text;
    const sub = el.querySelector('.gal-aff-sub');
    if (sub) sub.textContent = badge.subText;
    el.classList.remove('is-visible');
    void el.offsetWidth;
    el.classList.add('is-visible');
    clearTimeout(floatTimer);
    floatTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 1850);
  }

  function triggerEmotionChoreo(choreo) {
    const stage = getStage();
    if (!stage || !choreo) return;
    const reduced = prefersReducedMotion(win);

    const bubble = ensureEl(stage, 'galEmoteBubble', 'gal-emote-bubble');
    if (bubble) {
      bubble.dataset.tone = choreo.tone;
      bubble.textContent = choreo.symbol;
      bubble.classList.remove('is-visible');
      void bubble.offsetWidth;
      bubble.classList.add('is-visible');
      clearTimeout(emoteTimer);
      emoteTimer = setTimeout(() => {
        bubble.classList.remove('is-visible');
      }, 1550);
    }

    if (reduced) return;

    const portrait = getPortraitHost();
    if (portrait && choreo.motionClass) {
      portrait.classList.remove(
        'gal-motion-bounce',
        'gal-motion-hop',
        'gal-motion-sway',
        'gal-motion-droop',
        'gal-motion-tilt'
      );
      void portrait.offsetWidth;
      portrait.classList.add(choreo.motionClass);
      clearTimeout(motionTimer);
      motionTimer = setTimeout(() => {
        portrait.classList.remove(choreo.motionClass);
      }, 780);
    }

    if (choreo.stageShake) {
      stage.classList.remove('gal-stage-microshake');
      void stage.offsetWidth;
      stage.classList.add('gal-stage-microshake');
      clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => {
        stage.classList.remove('gal-stage-microshake');
      }, 280);
    }
  }

  function ensureDialogueCursor() {
    const winEl = doc.querySelector('#tab-story .vn-dialogue-window');
    if (!winEl) return;
    ensureEl(winEl, 'galDialogueNextCursor', 'gal-next-cursor');
  }

  function handleTurnApplied(payload = {}) {
    ensureDialogueCursor();
    const lang = getUiLanguage();
    const eyecatch = buildEyecatchPayload(payload, lang);
    if (eyecatch) showEyecatch(eyecatch);

    const delta = Number(payload.affectionDelta) || 0;
    const stageUp = Boolean(
      payload.stageBefore &&
      payload.stageAfter &&
      payload.stageBefore !== payload.stageAfter &&
      delta >= 0
    );
    const badge = formatAffectionDeltaBadge(delta, stageUp, lang);
    if (badge) showAffectionFloat(badge);

    const choreo = resolveEmotionChoreography(payload.emotion, payload.intensity);
    if (choreo) triggerEmotionChoreo(choreo);
  }

  const unsub = bus && typeof bus.on === 'function' ? bus.on('turn:applied', handleTurnApplied) : () => {};
  ensureDialogueCursor();

  return {
    handleTurnApplied,
    showEyecatch,
    showAffectionFloat,
    triggerEmotionChoreo,
    destroy() {
      clearTimeout(eyecatchTimer);
      clearTimeout(floatTimer);
      clearTimeout(emoteTimer);
      clearTimeout(motionTimer);
      clearTimeout(shakeTimer);
      try { unsub(); } catch (_) {}
    }
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const boot = () => {
    const sharedBus = window.__claudeBus || null;
    window.__galDirector = createGalDirector({
      doc: document,
      bus: sharedBus,
      win: window
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
