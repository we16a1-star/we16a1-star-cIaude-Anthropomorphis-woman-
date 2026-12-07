/**
 * ambience.js — BGM-2 零外部音檔之 Web Audio 程序化場景環境音
 *
 * 透過 audio-bus.js 之 `fx` 聲道現場合成：
 *   - `rain`      雨夜細雨（粉紅雜訊＋雙帶通濾波＋柔和雨滴脈衝）
 *   - `fireplace` 夜間壁爐（低頻暖火雜訊＋隨機微弱木柴劈啪）
 *   - `auto`      自動跟隨目前場景（rainy-night → rain；night → fireplace；其餘靜音）
 *   - `off`       關閉
 *
 * 零網路請求、零 404 風險、切至背景隨 audioBus 自動掛起。
 */

import { audioBus } from './audio-bus.js';

export const STORAGE_KEY_AMBIENCE_PREF = 'claude_novel_ambience_v1';
export const AMBIENCE_MODES = Object.freeze([
  { id: 'off', label: '關閉' },
  { id: 'auto', label: '自動跟隨場景（雨夜細雨／夜間壁爐）' },
  { id: 'rain', label: '雨夜細雨（常駐）' },
  { id: 'fireplace', label: '古籍室壁爐（常駐）' },
  { id: 'library', label: '古籍書庫靜謐微風（常駐）' },
  { id: 'breeze', label: '窗邊晨風（常駐）' }
]);
export const DEFAULT_AMBIENCE_PREF = Object.freeze({ mode: 'auto', volume: 0.42 });

const MODE_SET = new Set(AMBIENCE_MODES.map((m) => m.id));

function clamp01(v, fb) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fb;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function normalizeAmbiencePreference(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    mode: MODE_SET.has(src.mode) ? src.mode : DEFAULT_AMBIENCE_PREF.mode,
    volume: clamp01(src.volume, DEFAULT_AMBIENCE_PREF.volume)
  };
}

export function loadAmbiencePreference(storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return { ...DEFAULT_AMBIENCE_PREF };
  try {
    const raw = store.getItem(STORAGE_KEY_AMBIENCE_PREF);
    if (!raw) return { ...DEFAULT_AMBIENCE_PREF };
    return normalizeAmbiencePreference(JSON.parse(raw));
  } catch (_) {
    return { ...DEFAULT_AMBIENCE_PREF };
  }
}

export function saveAmbiencePreference(patch, storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const next = normalizeAmbiencePreference({ ...loadAmbiencePreference(store), ...(patch && typeof patch === 'object' ? patch : {}) });
  if (store) {
    try {
      store.setItem(STORAGE_KEY_AMBIENCE_PREF, JSON.stringify(next));
    } catch (_) {}
  }
  return next;
}

export function resolveAmbienceKind(mode, sceneKey) {
  if (mode === 'rain' || mode === 'fireplace' || mode === 'library' || mode === 'breeze') return mode;
  if (mode !== 'auto') return 'off';
  const k = String(sceneKey || '').toLowerCase();
  if (k.includes('rain')) return 'rain';
  if (k.includes('night')) return 'fireplace';
  return 'off';
}

function createPinkNoiseBuffer(ctx, seconds = 3) {
  const len = Math.max(1024, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
  }
  return buf;
}

export class AmbienceEngine {
  constructor(options = {}) {
    this.storage = options.storage || null;
    this.bus = options.audioBus || audioBus;
    this.pref = loadAmbiencePreference(this.storage);
    this.sceneKey = 'default';
    this.activeKind = 'off';
    this.nodes = [];
    this.pulseTimer = null;
    this.noiseBuffer = null;
    try {
      this.bus.setLevel('fx', this.pref.volume);
    } catch (_) {}
  }

  getPreference() {
    return { ...this.pref };
  }

  updatePreference(patch) {
    this.pref = saveAmbiencePreference(patch, this.storage);
    try {
      this.bus.setLevel('fx', this.pref.volume);
    } catch (_) {}
    this.sync();
    return this.getPreference();
  }

  setScene(sceneKey) {
    this.sceneKey = String(sceneKey || 'default');
    this.sync();
  }

  stop(fadeSec = 0.45) {
    if (this.pulseTimer) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    const oldNodes = this.nodes;
    this.nodes = [];
    this.activeKind = 'off';
    if (!oldNodes.length) return;
    const ctx = this.bus?.context;
    const mainGain = oldNodes.find((n) => n && n.__ambienceMasterGain);
    if (ctx && mainGain && mainGain.gain && fadeSec > 0.02) {
      try {
        const now = ctx.currentTime;
        const cur = Math.max(0.0001, Number(mainGain.gain.value) || 0.0001);
        mainGain.gain.cancelScheduledValues(now);
        mainGain.gain.setValueAtTime(cur, now);
        mainGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        setTimeout(() => {
          for (const n of oldNodes) {
            try { n.stop?.(); } catch (_) {}
            try { n.disconnect?.(); } catch (_) {}
          }
        }, Math.ceil((fadeSec + 0.08) * 1000));
        return;
      } catch (_) {}
    }
    for (const n of oldNodes) {
      try { n.stop?.(); } catch (_) {}
      try { n.disconnect?.(); } catch (_) {}
    }
  }

  _spawnOrganicBurst(ctx, fxIn, target) {
    if (!this.noiseBuffer) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const offset = Math.random() * Math.max(0.1, (this.noiseBuffer.duration || 3) - 0.15);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const env = ctx.createGain();
      if (target === 'rain') {
        // 玻璃窗輕點雨滴聲（帶通濾波短脈衝，非生硬正弦嗶聲）
        bp.frequency.value = 1800 + Math.random() * 1900;
        bp.Q.value = 5.5;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.09 + Math.random() * 0.06, t + 0.003);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      } else if (target === 'fireplace') {
        // 木柴溫暖微劈啪（高頻短裂紋聲）
        bp.frequency.value = 2600 + Math.random() * 2400;
        bp.Q.value = 2.8;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.13 + Math.random() * 0.11, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
      } else {
        // 書庫微風／翻頁遠聲
        bp.frequency.value = 900 + Math.random() * 600;
        bp.Q.value = 1.6;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.04, t + 0.035);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      }
      src.connect(bp);
      bp.connect(env);
      env.connect(fxIn);
      src.start(t, offset, 0.16);
    } catch (_) {}
  }

  sync() {
    const target = resolveAmbienceKind(this.pref.mode, this.sceneKey);
    if (target === 'off') {
      this.stop(0.45);
      return;
    }
    if (target === this.activeKind && this.nodes.length > 0) return;

    this.stop(0.45);
    try {
      this.bus.unlock();
      this.bus.setActive(true);
    } catch (_) {}

    const ctx = this.bus.context;
    const fxIn = this.bus.input('fx');
    if (!ctx || !fxIn) return;

    if (!this.noiseBuffer) {
      this.noiseBuffer = createPinkNoiseBuffer(ctx, 4);
    }

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    gain.__ambienceMasterGain = true;
    const now = ctx.currentTime;

    // 緩慢呼吸 LFO（讓雨勢、壁爐火光、窗邊微風自然起伏）
    let lfo = null;
    let lfoDepth = null;
    const attachLfo = (rateHz, depthHz) => {
      if (typeof ctx.createOscillator !== 'function') return;
      try {
        lfo = ctx.createOscillator();
        lfoDepth = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = rateHz;
        lfoDepth.gain.value = depthHz;
        lfo.connect(lfoDepth);
        lfoDepth.connect(filter.frequency);
        lfo.start(now);
      } catch (_) {}
    };

    if (target === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1080;
      filter.Q.value = 0.58;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.54, now + 1.1);
      attachLfo(0.09, 140);
    } else if (target === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 0.75;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.68, now + 1.1);
      attachLfo(0.24, 55);
    } else if (target === 'library') {
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.7;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 1.2);
      attachLfo(0.07, 45);
    } else {
      // breeze: 輕柔窗邊微風
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 0.85;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 1.2);
      attachLfo(0.11, 160);
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(fxIn);
    src.start(0);
    this.nodes.push(src, filter, gain);
    if (lfo) this.nodes.push(lfo);
    if (lfoDepth) this.nodes.push(lfoDepth);
    this.activeKind = target;

    // 輕微有機雨滴／壁爐劈啪／書庫微響點綴
    const prob = target === 'rain' ? 0.45 : (target === 'fireplace' ? 0.34 : 0.12);
    this.pulseTimer = setInterval(() => {
      if (this.activeKind !== target || !this.bus.context || this.bus.context.state !== 'running') return;
      if (Math.random() > prob) return;
      this._spawnOrganicBurst(ctx, fxIn, target);
    }, 340);
  }
}

export const ambienceEngine = new AmbienceEngine();
