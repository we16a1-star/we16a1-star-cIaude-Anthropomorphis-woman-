/**
 * vn-sfx.js — Galgame 介面與演出程序化音效引擎（純 Web Audio 合成，零外部音檔）
 *
 * 經由 audioBus.shortOut('fx') 出聲，與全局靜音、主音量及切換背景自動掛起完全整合。
 */

import { audioBus } from './audio-bus.js';

export const VN_SFX_STORAGE_KEY = 'claude_novel_vn_sfx_v1';
export const DEFAULT_VN_SFX_PREF = Object.freeze({ enabled: true, volume: 0.55 });

function clamp01(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function loadVnSfxPreference(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const raw = storage?.getItem?.(VN_SFX_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VN_SFX_PREF };
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed?.enabled !== false,
      volume: clamp01(parsed?.volume, DEFAULT_VN_SFX_PREF.volume)
    };
  } catch (_) {
    return { ...DEFAULT_VN_SFX_PREF };
  }
}

export function saveVnSfxPreference(patch = {}, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const cur = loadVnSfxPreference(storage);
  const next = {
    enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : cur.enabled,
    volume: patch.volume !== undefined ? clamp01(patch.volume, cur.volume) : cur.volume
  };
  try {
    storage?.setItem?.(VN_SFX_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}

function scheduleTone(ctx, dest, {
  type = 'sine',
  freq = 440,
  endFreq = 0,
  startOffset = 0,
  duration = 0.08,
  gain = 0.12
}) {
  if (!ctx || !dest || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
    return;
  }
  const t0 = Math.max(0, Number(ctx.currentTime) || 0) + Math.max(0, startOffset);
  const dur = Math.max(0.015, duration);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), t0);
  if (endFreq > 0 && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  }
  amp.gain.setValueAtTime(0.0001, t0);
  if (typeof amp.gain.linearRampToValueAtTime === 'function') {
    amp.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.012, dur * 0.25));
  }
  if (typeof amp.gain.exponentialRampToValueAtTime === 'function') {
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  osc.connect(amp);
  amp.connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.01);
}

const CUE_RECIPES = {
  hover: [
    { type: 'triangle', freq: 1180, endFreq: 960, startOffset: 0, duration: 0.032, gain: 0.055 }
  ],
  select: [
    { type: 'triangle', freq: 659.25, endFreq: 880, startOffset: 0, duration: 0.075, gain: 0.14 },
    { type: 'sine', freq: 1318.51, startOffset: 0.03, duration: 0.11, gain: 0.09 }
  ],
  advance: [
    { type: 'triangle', freq: 520, endFreq: 390, startOffset: 0, duration: 0.038, gain: 0.075 }
  ],
  save: [
    { type: 'sine', freq: 587.33, startOffset: 0, duration: 0.12, gain: 0.13 },
    { type: 'sine', freq: 880, startOffset: 0.07, duration: 0.18, gain: 0.14 },
    { type: 'triangle', freq: 1174.66, startOffset: 0.14, duration: 0.22, gain: 0.09 }
  ],
  load: [
    { type: 'sine', freq: 880, startOffset: 0, duration: 0.11, gain: 0.11 },
    { type: 'sine', freq: 659.25, startOffset: 0.07, duration: 0.13, gain: 0.11 },
    { type: 'sine', freq: 783.99, startOffset: 0.14, duration: 0.22, gain: 0.12 }
  ],
  book: [
    { type: 'triangle', freq: 440, endFreq: 587.33, startOffset: 0, duration: 0.08, gain: 0.1 },
    { type: 'sine', freq: 987.77, startOffset: 0.05, duration: 0.16, gain: 0.08 }
  ],
  affectionUp: [
    { type: 'sine', freq: 659.25, startOffset: 0, duration: 0.11, gain: 0.12 },
    { type: 'sine', freq: 830.61, startOffset: 0.075, duration: 0.12, gain: 0.12 },
    { type: 'sine', freq: 1046.5, startOffset: 0.15, duration: 0.24, gain: 0.13 }
  ],
  affectionDown: [
    { type: 'triangle', freq: 392, startOffset: 0, duration: 0.14, gain: 0.11 },
    { type: 'triangle', freq: 311.13, startOffset: 0.1, duration: 0.22, gain: 0.1 }
  ],
  milestone: [
    { type: 'sine', freq: 523.25, startOffset: 0, duration: 0.16, gain: 0.13 },
    { type: 'sine', freq: 659.25, startOffset: 0.08, duration: 0.18, gain: 0.13 },
    { type: 'sine', freq: 783.99, startOffset: 0.16, duration: 0.22, gain: 0.13 },
    { type: 'triangle', freq: 1046.5, startOffset: 0.24, duration: 0.36, gain: 0.14 }
  ],
  surprise: [
    { type: 'sine', freq: 540, endFreq: 1120, startOffset: 0, duration: 0.09, gain: 0.15 },
    { type: 'triangle', freq: 1320, startOffset: 0.05, duration: 0.08, gain: 0.08 }
  ],
  heartbeat: [
    { type: 'sine', freq: 92, endFreq: 56, startOffset: 0, duration: 0.11, gain: 0.24 },
    { type: 'sine', freq: 84, endFreq: 52, startOffset: 0.17, duration: 0.13, gain: 0.2 }
  ],
  unlock: [
    { type: 'sine', freq: 587.33, startOffset: 0, duration: 0.2, gain: 0.12 },
    { type: 'sine', freq: 739.99, startOffset: 0.09, duration: 0.22, gain: 0.12 },
    { type: 'sine', freq: 880, startOffset: 0.18, duration: 0.26, gain: 0.13 },
    { type: 'sine', freq: 1174.66, startOffset: 0.28, duration: 0.42, gain: 0.14 }
  ]
};

export const VN_SFX_CUES = Object.freeze(Object.keys(CUE_RECIPES));

export class VnSfxEngine {
  constructor(options = {}) {
    this.storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    this.bus = options.audioBus || audioBus;
    this.pref = loadVnSfxPreference(this.storage);
    this.listeners = new Set();
    this.lastHoverAt = 0;
  }

  isEnabled() {
    return Boolean(this.pref.enabled);
  }

  getVolume() {
    return this.pref.volume;
  }

  getSnapshot() {
    return { enabled: Boolean(this.pref.enabled), volume: this.pref.volume };
  }

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      try { fn(snap); } catch (_) {}
    }
  }

  setEnabled(enabled) {
    this.pref = saveVnSfxPreference({ enabled: Boolean(enabled) }, this.storage);
    this.emit();
    return this.pref.enabled;
  }

  setVolume(volume) {
    this.pref = saveVnSfxPreference({ volume }, this.storage);
    this.emit();
    return this.pref.volume;
  }

  play(kind) {
    if (!this.pref.enabled || this.pref.volume <= 0) return false;
    const recipe = CUE_RECIPES[String(kind || '').trim()];
    if (!recipe) return false;
    const now = Date.now();
    if (kind === 'hover') {
      if (now - this.lastHoverAt < 45) return false;
      this.lastHoverAt = now;
    }
    try {
      this.bus?.unlock?.();
      this.bus?.setActive?.(true);
      const busReady = typeof this.bus?.shortOut === 'function' ? this.bus : null;
      const ctx = this.bus?.context;
      const dest = busReady ? busReady.shortOut('fx') : null;
      if (!ctx || !dest) return false;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { void ctx.resume(); } catch (_) {}
      }
      const vol = this.pref.volume;
      for (const note of recipe) {
        scheduleTone(ctx, dest, {
          ...note,
          gain: (note.gain || 0.1) * vol
        });
      }
      return true;
    } catch (_) {
      return false;
    }
  }
}

export const vnSfx = new VnSfxEngine({
  audioBus: (typeof window !== 'undefined' && window.__audioBus) || audioBus
});

export function mountVnSfxAutoHooks({
  doc = typeof document !== 'undefined' ? document : null,
  bus = typeof window !== 'undefined' ? window.__claudeBus : null,
  engine = vnSfx
} = {}) {
  if (!doc || !engine) return () => {};
  const cleanups = [];

  const onPointerOver = (ev) => {
    const btn = ev.target?.closest?.('.choice-btn');
    if (btn && !btn.disabled) engine.play('hover');
  };
  const onClick = (ev) => {
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return;
    if (target.closest('.choice-btn')) {
      engine.play('select');
      return;
    }
    if (target.closest('#quickSaveBtn')) {
      engine.play('save');
      return;
    }
    if (target.closest('#quickLoadBtn')) {
      engine.play('load');
      return;
    }
    if (target.closest('#galLobbyOpenBtn, #heroineShowcaseOpenBtn, #tab-story-btn, .book-cover-enter-btn')) {
      engine.play('book');
      return;
    }
    if (target.closest('.vn-dialogue-window') && !target.closest('button, a, input, select, textarea')) {
      engine.play('advance');
    }
  };

  doc.addEventListener('pointerover', onPointerOver, { passive: true });
  doc.addEventListener('click', onClick, { passive: true });
  cleanups.push(() => {
    doc.removeEventListener('pointerover', onPointerOver);
    doc.removeEventListener('click', onClick);
  });

  if (bus && typeof bus.on === 'function') {
    const unsubTurn = bus.on('turn:applied', (payload = {}) => {
      if (payload.ending && !payload.gameOver) {
        engine.play('unlock');
        return;
      }
      const delta = Number(payload.affectionDelta) || 0;
      const stageUp = Boolean(payload.stageBefore && payload.stageAfter && payload.stageBefore !== payload.stageAfter && delta >= 0);
      if (stageUp) {
        engine.play('milestone');
        return;
      }
      if (delta >= 1) {
        engine.play('affectionUp');
      } else if (delta <= -1) {
        engine.play('affectionDown');
      }
      const emo = String(payload.emotion || '').toLowerCase();
      const intensity = Number(payload.intensity) || 1;
      if (emo === 'surprised' && intensity >= 2) {
        engine.play('surprise');
      } else if ((emo === 'shy' || emo === 'tender') && intensity >= 2) {
        engine.play('heartbeat');
      }
    });
    const unsubCard = bus.on('card:imported', () => {
      engine.play('unlock');
    });
    cleanups.push(unsubTurn, unsubCard);
  }

  return () => {
    for (const fn of cleanups) {
      try { fn(); } catch (_) {}
    }
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.__vnSfx = vnSfx;
  const boot = () => {
    const sharedBus = window.__claudeBus || null;
    if (window.__audioBus) vnSfx.bus = window.__audioBus;
    mountVnSfxAutoHooks({ doc: document, bus: sharedBus, engine: vnSfx });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
