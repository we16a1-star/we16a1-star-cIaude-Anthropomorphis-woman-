/**
 * render-bgm.mjs — 《Claude娘的圖書館》原創配樂離線合成渲染器（v2 聲學與編曲升級版）
 *
 * 讀取 tools/bgm/bgm-score.json（15 首完整樂譜與 15 種合成樂器規格），
 * 以純 Node.js DSP 合成 44.1 kHz 立體聲母帶 WAV：
 *   - 完整解析科學音高、拍號、和弦（含斜線低音）與最小距離聲部連接（Voice Leading）
 *   - 完整實作 15 首曲目之 A2/B2/A3/A4 配器變化、四小節樂句呼吸動態、柔和和弦滾奏與微人性化
 *   - 升級 15 種合成樂器：
 *       • 分數延遲 Karplus-Strong 撥弦（豎琴／撥奏高音區音準誤差 < 1 cent）
 *       • 動態泛音衰減＋軟毛氈鎚瞬態＋鍵位聲像（felt-piano / marimba / celesta / music-box）
 *       • 隨機起始相位＋S 曲線弓弦起音＋抒情樂句弧度＋松香／氣息紋理（violin / cello / flute / clarinet）
 *   - 木質圖書館立體聲混響（11/19/31/46 ms 早期反射＋18 ms 預延遲＋4 kHz 溫暖阻尼＋18% 交叉擴散）
 *   - 雙遍無縫循環渲染（Double-Pass Seamless Loop）：連播兩遍取第二遍精確取樣，混響尾音自然銜接
 *   - 母帶處理：30 Hz 高通 → 3 段圖書館母帶 EQ → 2:1 溫和壓縮 → K 加權 -18.0 LUFS 正規化 → -1.2 dBTP 軟限制器
 *
 * 用法：node tools/bgm/render-bgm.mjs [--out <dir>] [--sr 44100] [--only bgm-title]
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const scorePath = join(__dirname, 'bgm-score.json');

const args = process.argv.slice(2);
const opt = (k, def) => {
  const i = args.indexOf('--' + k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const outDir = resolve(opt('out', join(__dirname, 'rendered-wav')));
const SR = Number(opt('sr', '44100'));
const onlyId = opt('only', '');
mkdirSync(outDir, { recursive: true });

const score = JSON.parse(readFileSync(scorePath, 'utf8'));
const TWO_PI = 2 * Math.PI;

// ---- 確定性偽亂數（確保每次渲染可重現、零雜訊漂移）----
function makeRng(seed = 20261122) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NOTE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function parseNoteToMidi(token) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(token || '').trim());
  if (!m) return null;
  let semi = NOTE_SEMI[m[1].toUpperCase()];
  if (m[2] === '#') semi += 1;
  else if (m[2] === 'b') semi -= 1;
  const oct = Number(m[3]);
  return (oct + 1) * 12 + semi;
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function dbToAmp(db) {
  return Math.pow(10, db / 20);
}

const KEY_SCALES = {
  'D major':  [2, 4, 6, 7, 9, 11, 1],
  'G major':  [7, 9, 11, 0, 2, 4, 6],
  'F major':  [5, 7, 9, 10, 0, 2, 4],
  'C major':  [0, 2, 4, 5, 7, 9, 11],
  'D dorian': [2, 4, 5, 7, 9, 11, 0],
  'D minor':  [2, 4, 5, 7, 9, 10, 1],
  'A minor':  [9, 11, 0, 2, 4, 5, 7]
};

function diatonicShift(midi, steps, keyName) {
  const scale = KEY_SCALES[keyName] || KEY_SCALES['C major'];
  const pc = ((midi % 12) + 12) % 12;
  let bestIdx = 0;
  let bestDist = 99;
  for (let i = 0; i < scale.length; i++) {
    const d = Math.min(Math.abs(scale[i] - pc), 12 - Math.abs(scale[i] - pc));
    if (d < bestDist) { bestDist = d; bestIdx = i; }
  }
  const oct = Math.floor(midi / 12);
  let targetIdx = bestIdx + steps;
  let octDelta = 0;
  while (targetIdx < 0) { targetIdx += 7; octDelta -= 1; }
  while (targetIdx >= 7) { targetIdx -= 7; octDelta += 1; }
  let res = (oct + octDelta) * 12 + scale[targetIdx];
  if (steps < 0 && res > midi) res -= 12;
  if (steps > 0 && res < midi) res += 12;
  return res;
}

// ---- 和弦解析與最小距離聲部連接 ----
function parseChord(symbol) {
  const parts = String(symbol || 'C').trim().split('/');
  const main = parts[0];
  const slash = parts[1] || '';
  const m = /^([A-G])([#b]?)(.*)$/.exec(main);
  if (!m) return { rootPc: 0, bassPc: 0, intervals: [0, 4, 7] };
  let rootPc = NOTE_SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  rootPc = ((rootPc % 12) + 12) % 12;

  let bassPc = rootPc;
  if (slash) {
    const sm = /^([A-G])([#b]?)$/.exec(slash.trim());
    if (sm) {
      bassPc = ((NOTE_SEMI[sm[1]] + (sm[2] === '#' ? 1 : sm[2] === 'b' ? -1 : 0)) % 12 + 12) % 12;
    }
  }

  const qual = m[3] || '';
  let intervals = [0, 4, 7];
  if (qual === 'm') intervals = [0, 3, 7];
  else if (qual === '7') intervals = [0, 4, 7, 10];
  else if (qual === 'maj7') intervals = [0, 4, 7, 11];
  else if (qual === 'm7') intervals = [0, 3, 7, 10];
  else if (qual === 'm9') intervals = [0, 3, 7, 10, 14];
  else if (qual === 'maj9') intervals = [0, 4, 7, 11, 14];
  else if (qual === '6') intervals = [0, 4, 7, 9];
  else if (qual === 'sus4') intervals = [0, 5, 7];
  else if (qual === '7sus4') intervals = [0, 5, 7, 10];
  else if (qual === 'add9') intervals = [0, 4, 7, 14];

  return { rootPc, bassPc, intervals };
}

function voiceChord(chord, prevMidis = null) {
  // 限制在 C3 (48) ~ C5 (72)
  const base = 48 + chord.rootPc;
  const raw = chord.intervals.map((iv) => {
    let n = base + iv;
    while (n > 72) n -= 12;
    while (n < 48) n += 12;
    return n;
  });
  if (!prevMidis || !prevMidis.length) return raw.sort((a, b) => a - b);
  const center = prevMidis.reduce((a, b) => a + b, 0) / prevMidis.length;
  return raw
    .map((n) => {
      const cands = [n - 12, n, n + 12].filter((x) => x >= 48 && x <= 72);
      if (!cands.length) return n;
      cands.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
      return cands[0];
    })
    .sort((a, b) => a - b);
}

function bassMidiForPc(pc) {
  // E2 (40) ~ D#3 (51) 保持飽滿清晰
  let n = 36 + pc;
  if (n < 36) n += 12;
  if (n > 51) n -= 12;
  return n;
}

// ---- 15 種合成樂器音符渲染（寫入立體聲緩衝區，含獨立混響傳送軌）----
function renderNote(bufL, bufR, revL, revR, {
  inst, midi, startSec, durSec, gainAmp, sendAmp, pan = 0, rng
}) {
  if (!Number.isFinite(startSec) || durSec <= 0) return;
  const startIdx = Math.floor(startSec * SR);
  if (startIdx >= bufL.length) return;

  // 鋼琴鍵位自然聲像（低音偏左、高音偏右）
  let effPan = pan;
  if (inst === 'felt-piano' && Number.isFinite(midi)) {
    const keyPan = Math.max(-0.22, Math.min(0.22, ((midi - 60) / 28) * 0.22));
    effPan = Math.max(-0.85, Math.min(0.85, pan * 0.55 + keyPan));
  }
  const panL = Math.cos((effPan + 1) * Math.PI * 0.25);
  const panR = Math.sin((effPan + 1) * Math.PI * 0.25);

  if (inst === 'woodblock') {
    const len = Math.min(Math.floor(0.048 * SR), bufL.length - startIdx);
    const freq = 1650 + (rng() * 80 - 40);
    const w = TWO_PI * freq / SR;
    let y1 = 0, y2 = 0;
    const r = 0.935;
    const a1 = -2 * r * Math.cos(w);
    const a2 = r * r;
    for (let i = 0; i < len; i++) {
      const x = i < 28 ? (rng() * 2 - 1) * (1 - i / 28) : 0;
      const y = x - a1 * y1 - a2 * y2;
      y2 = y1; y1 = y;
      const env = Math.exp(-i / (0.013 * SR));
      const v = y * env * gainAmp * 0.42;
      const idx = startIdx + i;
      if (idx >= 0 && idx < bufL.length) {
        bufL[idx] += v * panL;
        bufR[idx] += v * panR;
        revL[idx] += v * sendAmp * panL;
        revR[idx] += v * sendAmp * panR;
      }
    }
    return;
  }

  if (!Number.isFinite(midi)) return;
  const effectiveMidi = inst === 'glockenspiel' ? midi + 12 : midi;
  let freq = midiToHz(effectiveMidi);
  if (inst === 'music-box') {
    freq *= Math.pow(2, ((rng() * 6 - 3) / 1200));
  }
  const velJitter = inst === 'felt-piano' ? (0.94 + rng() * 0.12) : (0.97 + rng() * 0.06);
  const amp = gainAmp * velJitter;

  // 分數延遲 Karplus-Strong 撥弦（pizzicato / harp / guzheng）
  if (inst === 'pizzicato' || inst === 'harp' || inst === 'guzheng') {
    const isHarp = inst === 'harp' || inst === 'guzheng';
    const bright = inst === 'guzheng' ? 0.72 : (inst === 'harp' ? 0.56 : 0.44);
    // 補償一階平滑濾波器造成的 (1 - bright) 取樣群延遲，讓高音準度 < 1 cent
    const exactDelay = Math.max(2.0, (SR / freq) - (1 - bright));
    const delayInt = Math.floor(exactDelay);
    const frac = exactDelay - delayInt;
    const bufLen = delayInt + 3;
    const ring = new Float32Array(bufLen);
    // 依頻率微調衰減，使高音不過長、低音飽滿自然
    const pitchNorm = Math.max(0, Math.min(1, (effectiveMidi - 48) / 36));
    const decay = inst === 'guzheng'
      ? (0.9978 - pitchNorm * 0.0015)
      : (inst === 'harp' ? (0.9972 - pitchNorm * 0.0018) : (0.9875 - pitchNorm * 0.004));
    const totalSec = isHarp ? Math.min(3.4, Math.max(durSec + 1.5, 2.0)) : Math.min(0.65, durSec + 0.28);
    const len = Math.min(Math.floor(totalSec * SR), bufL.length - startIdx);

    // 柔和撥弦激發（溫暖低通雜訊＋微量基頻共鳴，去直流偏移）
    let mean = 0;
    let excLp = 0;
    for (let i = 0; i < delayInt; i++) {
      const wn = rng() * 2 - 1;
      excLp = excLp * (1 - bright) + wn * bright;
      const body = 0.22 * Math.sin((TWO_PI * i) / exactDelay);
      const val = excLp * 0.85 + body;
      ring[i] = val;
      mean += val;
    }
    mean /= Math.max(1, delayInt);
    for (let i = 0; i < delayInt; i++) ring[i] -= mean;

    let writePtr = delayInt;
    let prevOut = 0;
    let bodyLp = 0;
    const atkRamp = Math.max(1, Math.floor(0.0018 * SR));
    for (let i = 0; i < len; i++) {
      let r0 = writePtr - delayInt;
      if (r0 < 0) r0 += bufLen;
      let r1 = r0 - 1;
      if (r1 < 0) r1 += bufLen;
      // 線性分數延遲插值
      const sample = ring[r0] * (1 - frac) + ring[r1] * frac;
      const filtered = decay * (sample * bright + prevOut * (1 - bright));
      prevOut = sample;
      ring[writePtr] = filtered;
      writePtr++;
      if (writePtr >= bufLen) writePtr = 0;

      bodyLp = bodyLp * 0.28 + sample * 0.72;
      const atkEnv = i < atkRamp ? (i / atkRamp) : 1;
      const tailFade = i > len - 520 ? (len - i) / 520 : 1;
      const v = bodyLp * amp * atkEnv * tailFade * (isHarp ? 0.82 : 0.88);
      const idx = startIdx + i;
      if (idx >= 0 && idx < bufL.length) {
        bufL[idx] += v * panL;
        bufR[idx] += v * panR;
        revL[idx] += v * sendAmp * panL;
        revR[idx] += v * sendAmp * panR;
      }
    }
    return;
  }

  // 其餘 12 種加法／減法合成樂器
  let tailSec = 0.35;
  let atkSec = 0.015;
  let decayTau = 1.4;
  let cutoffHz = 4000;
  let vibratoHz = 0;
  let vibratoCents = 0;
  let vibratoDelay = 0.6;
  let detuneCents = [0];
  let harmonics = [1];
  let harmonicRatios = null;
  let harmonicDecayRate = 0; // 高次泛音額外衰減速度（0 = 不額外衰減）
  let noiseMix = 0;
  let hammerThumpAmp = 0;
  let hammerThumpHz = 140;
  let hammerThumpTau = 0.008;
  let lyricalArch = false;
  let playDur = durSec;

  switch (inst) {
    case 'felt-piano': {
      atkSec = 0.007;
      const hiFactor = Math.max(0, Math.min(1, (effectiveMidi - 48) / 48));
      decayTau = 1.75 - hiFactor * 0.92;
      tailSec = Math.min(2.8, decayTau * 2.15);
      cutoffHz = 2250 - hiFactor * 200;
      detuneCents = [-1.6, 1.6];
      harmonics = [1, 0.44, 0.20, 0.10, 0.05, 0.025];
      harmonicDecayRate = 1.45;
      hammerThumpAmp = 0.085;
      hammerThumpHz = 135;
      hammerThumpTau = 0.007;
      break;
    }
    case 'string-pad':
      atkSec = Math.min(1.45, durSec * 0.45);
      tailSec = 1.7;
      cutoffHz = 1050;
      detuneCents = [-8, 0, 8];
      harmonics = [1, 0.48, 0.30, 0.21, 0.14, 0.09, 0.05];
      break;
    case 'celesta':
      atkSec = 0.002;
      decayTau = 1.15;
      tailSec = 2.3;
      cutoffHz = 4600;
      harmonics = [1, 0.28, 0.07];
      harmonicRatios = [1, 4, 7.1];
      harmonicDecayRate = 2.1;
      break;
    case 'music-box':
      atkSec = 0.002;
      decayTau = 0.85;
      tailSec = 1.8;
      cutoffHz = 5200;
      harmonics = [1, 0.20, 0.09];
      harmonicRatios = [1, 3, 6.2];
      harmonicDecayRate = 2.4;
      break;
    case 'flute':
      atkSec = 0.068;
      tailSec = 0.20;
      cutoffHz = 3200;
      harmonics = [1, 0.16, 0.045, 0.015];
      noiseMix = 0.028;
      vibratoHz = 5.1;
      vibratoCents = 11;
      vibratoDelay = 0.50;
      lyricalArch = true;
      break;
    case 'dizi':
      atkSec = 0.042;
      tailSec = 0.18;
      cutoffHz = 4200;
      harmonics = [1, 0.34, 0.14, 0.05];
      noiseMix = 0.042;
      vibratoHz = 5.4;
      vibratoCents = 14;
      vibratoDelay = 0.36;
      lyricalArch = true;
      break;
    case 'harpsichord':
      atkSec = 0.002;
      decayTau = 0.68;
      tailSec = 1.4;
      cutoffHz = 4800;
      detuneCents = [-2.2, 2.2];
      harmonics = [1, 0.62, 0.40, 0.25, 0.14, 0.08];
      harmonicDecayRate = 1.9;
      break;
    case 'clarinet':
      atkSec = 0.050;
      tailSec = 0.18;
      cutoffHz = 1750;
      harmonics = [1, 0.04, 0.32, 0.02, 0.16, 0, 0.07];
      noiseMix = 0.016;
      vibratoHz = 4.6;
      vibratoCents = 6;
      vibratoDelay = 0.65;
      lyricalArch = true;
      break;
    case 'cello':
      atkSec = 0.125;
      tailSec = 0.30;
      cutoffHz = 1350;
      detuneCents = [-2.5, 2.5];
      harmonics = [1, 0.62, 0.39, 0.25, 0.17, 0.11, 0.065];
      noiseMix = 0.011;
      vibratoHz = 4.9;
      vibratoCents = 13;
      vibratoDelay = 0.62;
      lyricalArch = true;
      break;
    case 'violin':
      atkSec = 0.095;
      tailSec = 0.26;
      cutoffHz = 2700;
      detuneCents = [-2.2, 2.2];
      harmonics = [1, 0.56, 0.40, 0.26, 0.17, 0.11, 0.065];
      noiseMix = 0.014;
      vibratoHz = 5.5;
      vibratoCents = 13;
      vibratoDelay = 0.50;
      lyricalArch = true;
      break;
    case 'bassoon':
      atkSec = 0.032;
      playDur = durSec * 0.58;
      tailSec = 0.13;
      cutoffHz = 1150;
      harmonics = [1, 0.52, 0.32, 0.21, 0.12];
      noiseMix = 0.010;
      break;
    case 'glockenspiel':
      atkSec = 0.0012;
      decayTau = 0.92;
      tailSec = 1.9;
      cutoffHz = 5800;
      harmonics = [1, 0.22];
      harmonicRatios = [1, 2.76];
      harmonicDecayRate = 2.6;
      break;
    case 'marimba':
      atkSec = 0.003;
      decayTau = 0.54;
      tailSec = 1.15;
      cutoffHz = 2800;
      harmonics = [1, 0.24, 0.045];
      harmonicRatios = [1, 4, 10];
      harmonicDecayRate = 3.2;
      hammerThumpAmp = 0.075;
      hammerThumpHz = 210;
      hammerThumpTau = 0.005;
      break;
    case 'upright-bass':
      atkSec = 0.016;
      decayTau = 1.25;
      tailSec = 0.42;
      cutoffHz = 560;
      harmonics = [1, 0.36, 0.11, 0.035];
      harmonicDecayRate = 1.8;
      hammerThumpAmp = 0.05;
      hammerThumpHz = 95;
      hammerThumpTau = 0.009;
      break;
    default:
      break;
  }

  const isPercussive = ['felt-piano', 'celesta', 'music-box', 'glockenspiel', 'marimba', 'upright-bass', 'harpsichord'].includes(inst);
  const totalSec = isPercussive ? Math.max(playDur, tailSec) : (playDur + tailSec);
  const len = Math.min(Math.floor(totalSec * SR), bufL.length - startIdx);
  if (len <= 0) return;

  const nyquist = SR * 0.46;
  const hNorm = harmonics.reduce((a, b) => a + b, 0) || 1;
  const detuneMul = detuneCents.map((c) => Math.pow(2, c / 1200));
  const useRandomPhase = !isPercussive;
  const phases = detuneMul.map(() => harmonics.map(() => (useRandomPhase ? rng() * TWO_PI : 0)));

  // 預計算每個泛音的指數亮度衰減係數（僅對打擊／鍵盤類樂器生效）
  const hCount = harmonics.length;
  const hEnv = new Float64Array(hCount);
  const hDecayMul = new Float64Array(hCount);
  for (let h = 0; h < hCount; h++) {
    hEnv[h] = harmonics[h];
    if (harmonicDecayRate > 0 && h > 0) {
      const ratio = harmonicRatios ? harmonicRatios[h] : (h + 1);
      const tauH = Math.max(0.06, decayTau / (1 + (ratio - 1) * harmonicDecayRate * 0.55));
      hDecayMul[h] = Math.exp(-1 / (tauH * SR));
    } else {
      hDecayMul[h] = 1;
    }
  }

  let lp = 0;
  let breathLp = 0;
  let thumpPhase = 0;
  const thumpInc = (TWO_PI * hammerThumpHz) / SR;
  const thumpDecayMul = hammerThumpAmp > 0 ? Math.exp(-1 / (hammerThumpTau * SR)) : 0;
  let thumpEnv = hammerThumpAmp;

  const atkSamples = Math.max(1, Math.floor(atkSec * SR));
  const playSamples = Math.max(1, Math.floor(playDur * SR));
  const isPad = inst === 'string-pad';
  const baseAlpha = Math.min(0.99, (TWO_PI * cutoffHz) / (SR + TWO_PI * cutoffHz));
  const vibOmega = TWO_PI * vibratoHz / SR;
  const padLfoOmega = TWO_PI * 0.15;
  const vibDelayHalfSamples = vibratoDelay * 0.5 * SR;
  const vibRampSamples = 0.35 * SR;
  const hasVibrato = vibratoHz > 0 && durSec > vibratoDelay;
  const invNorm = 1 / (hNorm * detuneMul.length);

  for (let i = 0; i < len; i++) {
    let vibMul = 1;
    if (hasVibrato && i > vibDelayHalfSamples) {
      const depth = Math.min(1, (i - vibDelayHalfSamples) / vibRampSamples);
      const cents = Math.sin(vibOmega * i) * vibratoCents * depth;
      // 1 cent = 2^(1/1200) - 1 ≈ 0.00057779（在 ±20 cent 內誤差 < 0.002%）
      vibMul = 1 + cents * 0.00057762265;
    }

    let sig = 0;
    for (let d = 0; d < detuneMul.length; d++) {
      const fBase = freq * detuneMul[d] * vibMul;
      const pArr = phases[d];
      for (let h = 0; h < hCount; h++) {
        const wAmp = hEnv[h];
        if (wAmp < 1e-5) continue;
        const ratio = harmonicRatios ? harmonicRatios[h] : (h + 1);
        const fh = fBase * ratio;
        if (fh >= nyquist) continue;
        pArr[h] += (TWO_PI * fh) / SR;
        if (pArr[h] > TWO_PI) pArr[h] -= TWO_PI;
        sig += Math.sin(pArr[h]) * wAmp;
      }
    }
    if (harmonicDecayRate > 0) {
      for (let h = 1; h < hCount; h++) hEnv[h] *= hDecayMul[h];
    }
    sig *= invNorm;

    // 軟毛氈琴鎚／木琴槌瞬態共鳴
    if (thumpEnv > 1e-4) {
      thumpPhase += thumpInc;
      sig += Math.sin(thumpPhase) * thumpEnv;
      thumpEnv *= thumpDecayMul;
    }

    // 弓弦松香／管樂氣息（起音瞬間略增臨場感）
    if (noiseMix > 0) {
      const wn = rng() * 2 - 1;
      breathLp = breathLp * 0.74 + wn * 0.26;
      const onsetBoost = i < atkSamples * 1.4 ? 1.45 : 1.0;
      sig += (wn - breathLp) * noiseMix * onsetBoost;
    }

    // 低通濾波（pad 含 0.15 Hz 緩慢明暗呼吸）
    let alpha = baseAlpha;
    if (isPad) {
      const fc = 1050 + 190 * Math.sin(padLfoOmega * (startSec + i / SR));
      alpha = Math.min(0.99, (TWO_PI * fc) / (SR + TWO_PI * fc));
    }
    lp += alpha * (sig - lp);

    // 包絡（S 曲線起音＋抒情樂句弧度／自然衰減）
    let env = 1;
    if (i < atkSamples) {
      const u = i / atkSamples;
      env = isPercussive ? u : (0.5 - 0.5 * Math.cos(Math.PI * u));
    } else if (isPercussive) {
      const dt = (i - atkSamples) / SR;
      env = Math.exp(-dt / decayTau);
      if (i > len - 600) env *= Math.max(0, (len - i) / 600);
    } else if (i > playSamples) {
      const relSamples = Math.max(1, len - playSamples);
      const relPos = (i - playSamples) / relSamples;
      env = Math.pow(Math.max(0, 1 - relPos), 1.75);
    } else if (lyricalArch) {
      // 柔和的弓弦／氣息推進弧度，避免像電子風琴一樣死板平直
      const pPos = (i - atkSamples) / Math.max(1, playSamples - atkSamples);
      env = 0.90 + 0.14 * Math.sin(Math.PI * Math.min(1, pPos));
    }

    const v = lp * env * amp;
    const idx = startIdx + i;
    if (idx >= 0 && idx < bufL.length) {
      bufL[idx] += v * panL;
      bufR[idx] += v * panR;
      revL[idx] += v * sendAmp * panL;
      revR[idx] += v * sendAmp * panR;
    }
  }
}

// ---- 解析單一小節旋律字串 ----
function parseMelodyBar(barStr) {
  const items = String(barStr || '').trim().split(/\s+/).filter(Boolean);
  const out = [];
  let beat = 0;
  for (const tok of items) {
    const [pitchStr, durStr] = tok.split(':');
    const dur = Number(durStr) || 1;
    if (pitchStr && pitchStr.toUpperCase() !== 'R') {
      const midi = parseNoteToMidi(pitchStr);
      if (midi !== null) out.push({ midi, beat, dur });
    }
    beat += dur;
  }
  return out;
}

// ---- 展開某一段（含 A2/B2/A3/A4 編曲變化）----
function resolveSectionSpec(track, secName, allTrackMap) {
  const raw = track.sections[secName];
  if (!raw) throw new Error(`Unknown section ${track.id}.${secName}`);
  let base = raw;
  if (raw.same) {
    base = track.sections[raw.same];
  } else if (raw.sameAs) {
    const [tId, sName] = raw.sameAs.split('.');
    base = allTrackMap.get(tId).sections[sName];
  }
  const chords = (raw.chords || base.chords || []).slice();
  const melody = (raw.melody || base.melody || []).slice();
  const layers = (raw.layers || base.layers || []).map((l) => ({ ...l }));
  return { chords, melody, layers, changes: raw.changes || '', secName };
}

function buildTrackEvents(track, allTrackMap) {
  const beatsPerBar = track.timeSig[0];
  const secPerBeat = 60 / track.bpm;
  const events = [];
  let barOffset = 0;
  let prevVoicing = null;
  const exprRng = makeRng(20261201 + track.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));

  const panForInst = {
    'felt-piano': -0.08, 'string-pad': 0.0, 'pizzicato': -0.24, 'harp': 0.26, 'guzheng': 0.24,
    'celesta': 0.22, 'music-box': 0.18, 'flute': -0.16, 'dizi': -0.14, 'clarinet': 0.14,
    'cello': -0.18, 'violin': 0.14, 'bassoon': -0.22, 'glockenspiel': 0.28,
    'marimba': -0.12, 'upright-bass': 0.0, 'woodblock': 0.30, 'harpsichord': 0.20
  };

  for (const secName of track.form) {
    const spec = resolveSectionSpec(track, secName, allTrackMap);
    const barCount = spec.chords.length;

    // 依全部 15 首曲目之變化段精準套用配器變化
    let layers = spec.layers.map((l) => ({ ...l }));
    let extraNotes = [];

    if (track.id === 'bgm-title' && secName === 'A2') {
      layers = [
        { inst: 'violin', role: 'melody', gainDb: -11, sendDb: -10 },
        { inst: 'felt-piano', role: 'melody-bar1-high', gainDb: -20, sendDb: -12 },
        { inst: 'felt-piano', role: 'comp', pattern: 'broken-8ths-1-5-8-10', gainDb: -19, sendDb: -12 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-16ths-1-3-5-8', gainDb: -21, sendDb: -11 },
        { inst: 'string-pad', role: 'pad', gainDb: -21, sendDb: -8 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -17, sendDb: -20 }
      ];
    } else if (track.id === 'bgm-day-default' && secName === 'A2') {
      layers = [
        { inst: 'clarinet', role: 'melody', gainDb: -12, sendDb: -13 },
        { inst: 'felt-piano', role: 'harmony-third-below', gainDb: -19, sendDb: -12 },
        { inst: 'pizzicato', role: 'comp', pattern: 'root-beat1-fifth-beat3', gainDb: -17, sendDb: -14 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -18, sendDb: -22 }
      ];
    } else if (track.id === 'bgm-day-default' && secName === 'B2') {
      const counter = ['R:4', 'R:4', 'R:4', 'R:4', 'E5:4', 'E5:4', 'D5:4', 'C5:2 A4:2'];
      extraNotes.push({ inst: 'clarinet', bars: counter, gainDb: -16, sendDb: -11 });
    } else if (track.id === 'bgm-morning-soft' && secName === 'A2') {
      layers = [
        { inst: 'glockenspiel', role: 'melody', gainDb: -17, sendDb: -10 },
        { inst: 'flute', role: 'harmony-sixth-below', gainDb: -16, sendDb: -12 },
        { inst: 'harp', role: 'comp', pattern: 'waltz-root-then-chord-chord', gainDb: -17, sendDb: -11 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-dotted-half', gainDb: -19, sendDb: -22 }
      ];
    } else if (track.id === 'bgm-evening-reading' && secName === 'A2') {
      layers.push({ inst: 'felt-piano', role: 'high-third-sparkle', gainDb: -21, sendDb: -10 });
    } else if (track.id === 'bgm-evening-reading' && secName === 'B2') {
      const counter = ['A3:4', 'G3:4', 'F3:4', 'E3:4', 'A3:4', 'G3:4', 'F3:4', 'G3:2 F3:2'];
      extraNotes.push({ inst: 'cello', bars: counter, gainDb: -14, sendDb: -11 });
    } else if (track.id === 'bgm-night-magic' && secName === 'A2') {
      layers = [
        { inst: 'music-box', role: 'melody', gainDb: -14, sendDb: -8 },
        { inst: 'celesta', role: 'echo-beat3-fourth-below', gainDb: -22, sendDb: -7 },
        { inst: 'string-pad', role: 'pad', gainDb: -19, sendDb: -6 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-8ths-1-5-9-10-slow', gainDb: -20, sendDb: -9 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -19, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-night-magic' && secName === 'B2') {
      const glints = ['D6:1 R:3', 'F6:1 R:3', 'A5:1 R:3', 'C6:1 R:3', 'D6:1 R:3', 'F6:1 R:3', 'A5:1 R:3', 'E6:1 R:3'];
      extraNotes.push({ inst: 'celesta', bars: glints, gainDb: -18, sendDb: -7 });
    } else if (track.id === 'bgm-rainy-night' && secName === 'A2') {
      layers = layers.map((l) => (l.role === 'melody' ? { ...l, gainDb: l.gainDb - 2 } : l));
      layers.push({ inst: 'cello', role: 'bass', pattern: 'root-whole-notes', gainDb: -15, sendDb: -10 });
    } else if (track.id === 'bgm-rainy-night' && secName === 'B2') {
      layers = [
        { inst: 'felt-piano', role: 'melody', gainDb: -12, sendDb: -9 },
        { inst: 'cello', role: 'bass', pattern: 'root-whole-notes', gainDb: -17, sendDb: -10 },
        { inst: 'felt-piano', role: 'comp', pattern: 'broken-8ths-1-5-8-10-soft', gainDb: -21, sendDb: -9 },
        { inst: 'string-pad', role: 'pad', gainDb: -22, sendDb: -7 }
      ];
    } else if (track.id === 'bgm-event-playful' && secName === 'A2') {
      layers = [
        { inst: 'clarinet', role: 'melody-staccato', gainDb: -12, sendDb: -15 },
        { inst: 'pizzicato', role: 'comp', pattern: 'offbeat-chord', gainDb: -18, sendDb: -15 },
        { inst: 'bassoon', role: 'bass', pattern: 'root-fifth-quarters-staccato', gainDb: -17, sendDb: -18 },
        { inst: 'woodblock', role: 'perc', pattern: 'offbeat-8ths-beats-2-4', gainDb: -27, sendDb: -20 }
      ];
    } else if (track.id === 'bgm-event-playful' && secName === 'A3') {
      layers = [
        { inst: 'glockenspiel', role: 'melody', gainDb: -16, sendDb: -12 },
        { inst: 'flute', role: 'melody', gainDb: -15, sendDb: -13 },
        { inst: 'bassoon', role: 'bass', pattern: 'root-fifth-quarters-staccato', gainDb: -17, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-event-playful' && secName === 'A4') {
      layers = [
        { inst: 'pizzicato', role: 'melody', gainDb: -10, sendDb: -15 },
        { inst: 'clarinet', role: 'harmony-third-below', gainDb: -15, sendDb: -15 },
        { inst: 'felt-piano', role: 'comp', pattern: 'offbeat-chord', gainDb: -21, sendDb: -13 },
        { inst: 'bassoon', role: 'bass', pattern: 'root-fifth-quarters-staccato', gainDb: -17, sendDb: -18 },
        { inst: 'woodblock', role: 'perc', pattern: 'offbeat-8ths-beats-2-4', gainDb: -27, sendDb: -20 }
      ];
    } else if (track.id === 'bgm-wait' && secName === 'A2') {
      // A2 加入極輕鋼琴羽毛筆停頓單音，如寫到一半微頓思索
      layers.push({ inst: 'felt-piano', role: 'comp', pattern: 'single-note-accent-beat1', gainDb: -23, sendDb: -10 });
    } else if (track.id === 'bgm-letter' && secName === 'A2') {
      // 補齊：旋律改由 clarinet 獨奏（-13 dB）；celesta 第 3 拍上方三度回音（-22 dB）；harp 改為更疏的 1-5-9 琶音
      layers = [
        { inst: 'clarinet', role: 'melody', gainDb: -13, sendDb: -10 },
        { inst: 'celesta', role: 'echo-beat3-third-above', gainDb: -22, sendDb: -8 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-8ths-1-5-9-sparse', gainDb: -20, sendDb: -10 },
        { inst: 'string-pad', role: 'pad', gainDb: -21, sendDb: -7 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -19, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-wonder' && secName === 'A2') {
      // 補齊：旋律改由 music-box（-15 dB）；celesta 偶數小節第 4 拍高八度閃光（-21 dB）；harp 改為 1-5-8-10 上行
      layers = [
        { inst: 'music-box', role: 'melody', gainDb: -15, sendDb: -8 },
        { inst: 'celesta', role: 'even-bar-beat4-octave-glint', gainDb: -21, sendDb: -7 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-8ths-1-5-8-10', gainDb: -20, sendDb: -9 },
        { inst: 'string-pad', role: 'pad', gainDb: -20, sendDb: -6 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -20, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-ending' && secName === 'A2') {
      // 補齊：旋律改由 violin（-11 dB）；鋼琴改為長和弦（-19 dB）
      layers = [
        { inst: 'violin', role: 'melody', gainDb: -11, sendDb: -8 },
        { inst: 'felt-piano', role: 'comp', pattern: 'block-chord-beat1-held', gainDb: -19, sendDb: -8 },
        { inst: 'string-pad', role: 'pad', gainDb: -20, sendDb: -6 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -19, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-tears' && secName === 'A2') {
      // 補齊：大提琴維持低鳴溫厚主奏（降八度回 A3–F4 真實音域），鋼琴單音點綴（-21 dB），弦樂墊變薄（-24 dB）
      layers = [
        { inst: 'cello', role: 'melody', octaveShift: -1, gainDb: -12, sendDb: -8 },
        { inst: 'felt-piano', role: 'comp', pattern: 'single-note-accent-beat1', gainDb: -21, sendDb: -9 },
        { inst: 'string-pad', role: 'pad', gainDb: -24, sendDb: -6 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -20, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-oracle' && secName === 'A2') {
      // 補齊：主旋律改由 glockenspiel（-18 dB）；單簧管低音域呼應線索暗湧（-19 dB）；celesta 第 3 拍高八度回音（-22 dB）
      layers = [
        { inst: 'glockenspiel', role: 'melody', gainDb: -18, sendDb: -9 },
        { inst: 'clarinet', role: 'harmony-third-below', gainDb: -19, sendDb: -11 },
        { inst: 'celesta', role: 'echo-beat3-octave-above', gainDb: -22, sendDb: -8 },
        { inst: 'marimba', role: 'comp', pattern: 'broken-8ths-1-5-8-10-soft', gainDb: -19, sendDb: -10 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-fifth-quarters-staccato', gainDb: -20, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-daily' && secName === 'A2') {
      // 補齊：旋律改由 clarinet（-13 dB）；長笛於偶數小節尾加一記上行裝飾音（-20 dB）
      layers = [
        { inst: 'clarinet', role: 'melody', gainDb: -13, sendDb: -9 },
        { inst: 'flute', role: 'even-bar-end-ornament', gainDb: -20, sendDb: -9 },
        { inst: 'felt-piano', role: 'comp', pattern: 'broken-8ths-1-5-8-10-soft', gainDb: -19, sendDb: -10 },
        { inst: 'pizzicato', role: 'comp', pattern: 'root-fifth-quarters-staccato', gainDb: -22, sendDb: -12 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -20, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-heroine-gpt' && secName === 'A2') {
      layers = [
        { inst: 'violin', role: 'melody', gainDb: -11, sendDb: -9 },
        { inst: 'celesta', role: 'even-bar-beat4-octave-glint', gainDb: -21, sendDb: -8 },
        { inst: 'guzheng', role: 'comp', pattern: 'arp-up-8ths-1-5-8-10', gainDb: -17, sendDb: -10 },
        { inst: 'string-pad', role: 'pad', gainDb: -20, sendDb: -7 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -18, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-heroine-gpt-astra' && secName === 'A2') {
      layers = [
        { inst: 'violin', role: 'melody', gainDb: -11, sendDb: -8 },
        { inst: 'celesta', role: 'echo-beat3-octave-above', gainDb: -20, sendDb: -7 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-16ths-1-3-5-8', gainDb: -18, sendDb: -8 },
        { inst: 'string-pad', role: 'pad', gainDb: -19, sendDb: -6 },
        { inst: 'cello', role: 'bass', pattern: 'root-whole-notes', gainDb: -18, sendDb: -14 }
      ];
    } else if (track.id === 'bgm-heroine-deepseek' && secName === 'A2') {
      layers = [
        { inst: 'flute', role: 'melody', gainDb: -13, sendDb: -10 },
        { inst: 'marimba', role: 'harmony-third-below', gainDb: -19, sendDb: -11 },
        { inst: 'glockenspiel', role: 'even-bar-beat4-octave-glint', gainDb: -21, sendDb: -9 },
        { inst: 'pizzicato', role: 'comp', pattern: 'root-fifth-quarters-staccato', gainDb: -18, sendDb: -12 },
        { inst: 'cello', role: 'bass', pattern: 'root-whole-notes', gainDb: -19, sendDb: -14 }
      ];
    } else if (track.id === 'bgm-heroine-gemini' && secName === 'A2') {
      layers = [
        { inst: 'glockenspiel', role: 'melody', gainDb: -16, sendDb: -9 },
        { inst: 'flute', role: 'melody', gainDb: -15, sendDb: -10 },
        { inst: 'harp', role: 'comp', pattern: 'arp-up-16ths-1-3-5-8', gainDb: -19, sendDb: -9 },
        { inst: 'pizzicato', role: 'comp', pattern: 'root-beat1-fifth-beat3', gainDb: -18, sendDb: -12 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -19, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-heroine-qwen' && secName === 'A2') {
      layers = [
        { inst: 'dizi', role: 'melody', gainDb: -13, sendDb: -10 },
        { inst: 'celesta', role: 'echo-beat3-third-above', gainDb: -22, sendDb: -9 },
        { inst: 'guzheng', role: 'comp', pattern: 'arp-up-8ths-1-5-8-10', gainDb: -17, sendDb: -10 },
        { inst: 'string-pad', role: 'pad', gainDb: -23, sendDb: -8 },
        { inst: 'woodblock', role: 'perc', pattern: 'offbeat-8ths-beats-2-4', gainDb: -28, sendDb: -18 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -19, sendDb: -20 }
      ];
    } else if (track.id === 'bgm-heroine-kimi' && secName === 'A2') {
      layers = [
        { inst: 'flute', role: 'melody', gainDb: -12, sendDb: -8 },
        { inst: 'celesta', role: 'echo-beat3-octave-above', gainDb: -20, sendDb: -7 },
        { inst: 'felt-piano', role: 'comp', pattern: 'broken-8ths-1-5-8-10-soft', gainDb: -18, sendDb: -9 },
        { inst: 'string-pad', role: 'pad', gainDb: -20, sendDb: -6 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-whole-notes', gainDb: -19, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-heroine-grok' && secName === 'A2') {
      layers = [
        { inst: 'clarinet', role: 'melody-staccato', gainDb: -12, sendDb: -11 },
        { inst: 'harpsichord', role: 'comp', pattern: 'waltz-root-then-chord-chord', gainDb: -17, sendDb: -12 },
        { inst: 'celesta', role: 'even-bar-beat4-octave-glint', gainDb: -21, sendDb: -9 },
        { inst: 'bassoon', role: 'bass', pattern: 'root-dotted-half', gainDb: -16, sendDb: -18 },
        { inst: 'woodblock', role: 'perc', pattern: 'waltz-beat3-tap', gainDb: -26, sendDb: -18 }
      ];
    } else if (track.id === 'bgm-heroine-glm' && secName === 'A2') {
      layers = [
        { inst: 'cello', role: 'melody', octaveShift: -1, gainDb: -12, sendDb: -9 },
        { inst: 'celesta', role: 'echo-beat3-octave-above', gainDb: -22, sendDb: -8 },
        { inst: 'felt-piano', role: 'comp', pattern: 'broken-8ths-1-5-8-10-soft', gainDb: -19, sendDb: -10 },
        { inst: 'string-pad', role: 'pad', gainDb: -22, sendDb: -7 },
        { inst: 'upright-bass', role: 'bass', pattern: 'root-half-notes', gainDb: -18, sendDb: -18 }
      ];
    }

    for (let b = 0; b < barCount; b++) {
      const barStartSec = (barOffset + b) * beatsPerBar * secPerBeat;
      const chordTokens = String(spec.chords[b] || 'C').trim().split(/\s+/);
      const melNotes = parseMelodyBar(spec.melody[b] || 'R:4');

      // 4 小節自然樂句呼吸動態（±1.2 dB 弧度，避免機械平直）
      const phrasePos = ((b % 4) + 0.5) / 4;
      const phraseDb = (Math.sin(Math.PI * phrasePos) - 0.55) * 2.2;
      const phraseMul = dbToAmp(phraseDb);
      const isEvenBar = (b % 2) === 1;

      // 先處理旋律與衍伸旋律層
      for (const layer of layers) {
        const gainAmp = dbToAmp(layer.gainDb ?? -14) * phraseMul;
        const sendAmp = dbToAmp(layer.sendDb ?? -12);
        const pan = panForInst[layer.inst] ?? 0;

        if (layer.role === 'melody' || layer.role === 'melody-staccato') {
          const octShift = (Number(layer.octaveShift) || 0) * 12;
          const durMul = layer.role === 'melody-staccato' ? 0.58 : 0.96;
          for (const n of melNotes) {
            const beatAccent = n.beat === 0 ? 1.04 : (n.beat === 2 ? 1.01 : 0.97);
            events.push({
              inst: layer.inst,
              midi: n.midi + octShift,
              startSec: barStartSec + n.beat * secPerBeat,
              durSec: n.dur * secPerBeat * durMul,
              gainAmp: gainAmp * beatAccent, sendAmp, pan
            });
          }
        } else if (layer.role === 'melody-bar1-high' && melNotes.length > 0) {
          events.push({
            inst: layer.inst,
            midi: melNotes[0].midi + 12,
            startSec: barStartSec,
            durSec: 1.5 * secPerBeat,
            gainAmp, sendAmp, pan: 0.2
          });
        } else if (layer.role === 'harmony-third-below') {
          for (const n of melNotes) {
            events.push({
              inst: layer.inst,
              midi: diatonicShift(n.midi, -2, track.key),
              startSec: barStartSec + n.beat * secPerBeat,
              durSec: n.dur * secPerBeat * 0.95,
              gainAmp, sendAmp, pan: -pan
            });
          }
        } else if (layer.role === 'harmony-sixth-below' && melNotes.length > 0) {
          events.push({
            inst: layer.inst,
            midi: diatonicShift(melNotes[0].midi, -5, track.key),
            startSec: barStartSec,
            durSec: beatsPerBar * secPerBeat * 0.92,
            gainAmp, sendAmp, pan: -0.12
          });
        } else if (layer.role === 'high-third-sparkle' && melNotes.length > 0) {
          for (let beat = 0; beat < beatsPerBar; beat += 2) {
            const ref = melNotes.find((n) => n.beat >= beat) || melNotes[0];
            let hi = diatonicShift(ref.midi, 2, track.key);
            while (hi < 72) hi += 12;
            events.push({
              inst: layer.inst,
              midi: hi,
              startSec: barStartSec + beat * secPerBeat,
              durSec: 1.5 * secPerBeat,
              gainAmp, sendAmp, pan: 0.22
            });
          }
        } else if (layer.role === 'echo-beat3-fourth-below' && melNotes.length > 0) {
          events.push({
            inst: layer.inst,
            midi: diatonicShift(melNotes[0].midi, -3, track.key),
            startSec: barStartSec + 2 * secPerBeat,
            durSec: 1.6 * secPerBeat,
            gainAmp, sendAmp, pan: -0.25
          });
        } else if (layer.role === 'echo-beat3-third-above' && melNotes.length > 0) {
          let echoMidi = diatonicShift(melNotes[0].midi, 2, track.key);
          while (echoMidi < 72) echoMidi += 12;
          events.push({
            inst: layer.inst,
            midi: echoMidi,
            startSec: barStartSec + 2 * secPerBeat,
            durSec: 1.5 * secPerBeat,
            gainAmp, sendAmp, pan: 0.26
          });
        } else if (layer.role === 'echo-beat3-octave-above' && melNotes.length > 0) {
          let echoMidi = melNotes[0].midi + 12;
          while (echoMidi > 96) echoMidi -= 12;
          events.push({
            inst: layer.inst,
            midi: echoMidi,
            startSec: barStartSec + 2 * secPerBeat,
            durSec: 1.2 * secPerBeat,
            gainAmp, sendAmp, pan: 0.28
          });
        } else if (layer.role === 'even-bar-beat4-octave-glint' && isEvenBar && melNotes.length > 0) {
          const ref = melNotes[melNotes.length - 1];
          let glintMidi = ref.midi + 12;
          while (glintMidi > 96) glintMidi -= 12;
          events.push({
            inst: layer.inst,
            midi: glintMidi,
            startSec: barStartSec + (beatsPerBar - 1) * secPerBeat,
            durSec: 1.4 * secPerBeat,
            gainAmp, sendAmp, pan: 0.30
          });
        } else if (layer.role === 'even-bar-end-ornament' && isEvenBar && melNotes.length > 0) {
          // 偶數小節尾第 4 拍的輕快上行雙音裝飾
          const ref = melNotes[melNotes.length - 1];
          let baseMidi = ref.midi;
          while (baseMidi < 67) baseMidi += 12;
          const up1 = diatonicShift(baseMidi, 1, track.key);
          const up2 = diatonicShift(baseMidi, 2, track.key);
          events.push({
            inst: layer.inst,
            midi: up1,
            startSec: barStartSec + (beatsPerBar - 1) * secPerBeat,
            durSec: 0.45 * secPerBeat,
            gainAmp: gainAmp * 0.92, sendAmp, pan: -0.22
          });
          events.push({
            inst: layer.inst,
            midi: up2,
            startSec: barStartSec + (beatsPerBar - 0.5) * secPerBeat,
            durSec: 0.52 * secPerBeat,
            gainAmp, sendAmp, pan: -0.18
          });
        } else if (layer.role === 'perc' && layer.pattern === 'offbeat-8ths-beats-2-4') {
          for (const beat of [1.5, 3.5]) {
            events.push({
              inst: 'woodblock', midi: null,
              startSec: barStartSec + beat * secPerBeat,
              durSec: 0.04, gainAmp, sendAmp, pan
            });
          }
        } else if (layer.role === 'perc' && layer.pattern === 'waltz-beat3-tap') {
          events.push({
            inst: 'woodblock', midi: null,
            startSec: barStartSec + 2 * secPerBeat,
            durSec: 0.04, gainAmp, sendAmp, pan
          });
        }
      }

      // 處理和弦／伴奏／低音層（支援單小節雙和弦）
      const segBeats = beatsPerBar / chordTokens.length;
      for (let ci = 0; ci < chordTokens.length; ci++) {
        const chord = parseChord(chordTokens[ci]);
        const voiced = voiceChord(chord, prevVoicing);
        prevVoicing = voiced;
        const bassMidi = bassMidiForPc(chord.bassPc);
        const fifthMidi = bassMidi + 7;
        const segStartSec = barStartSec + ci * segBeats * secPerBeat;
        const segDurSec = segBeats * secPerBeat;

        // 構建常用琶音音列（1, 3, 5, 8, 9, 10）
        const rootMid = 48 + chord.rootPc;
        const thirdIv = chord.intervals.includes(3) ? 3 : (chord.intervals.includes(5) && !chord.intervals.includes(4) ? 5 : 4);
        const p1 = rootMid;
        const p3 = rootMid + thirdIv;
        const p5 = rootMid + 7;
        const p8 = rootMid + 12;
        const p9 = rootMid + 14;
        const p10 = rootMid + 12 + thirdIv;

        for (const layer of layers) {
          const gainAmp = dbToAmp(layer.gainDb ?? -18) * (0.5 + 0.5 * phraseMul);
          const sendAmp = dbToAmp(layer.sendDb ?? -12);
          const pan = panForInst[layer.inst] ?? 0;

          if (layer.role === 'pad') {
            const isCelestaPad = layer.inst === 'celesta';
            const padScale = isCelestaPad ? dbToAmp(-3) : 1;
            for (let vi = 0; vi < voiced.length; vi++) {
              // 鋼片琴做 pad 時以 42 ms 輕柔滾奏點亮，避免塊狀生硬敲擊
              const staggerSec = isCelestaPad ? vi * 0.042 : 0;
              events.push({
                inst: layer.inst,
                midi: isCelestaPad ? voiced[vi] + 12 : voiced[vi],
                startSec: segStartSec + staggerSec,
                durSec: Math.max(0.4, segDurSec - staggerSec),
                gainAmp: (gainAmp * padScale) / Math.sqrt(voiced.length),
                sendAmp,
                pan: (vi - (voiced.length - 1) / 2) * 0.18
              });
            }
          } else if (layer.role === 'bass') {
            const pat = layer.pattern || 'root-half-notes';
            if (pat === 'root-whole-notes' || pat === 'root-dotted-half') {
              events.push({ inst: layer.inst, midi: bassMidi, startSec: segStartSec, durSec: segDurSec * 0.96, gainAmp, sendAmp, pan });
            } else if (pat === 'root-half-notes') {
              for (let beat = 0; beat < segBeats; beat += 2) {
                events.push({ inst: layer.inst, midi: bassMidi, startSec: segStartSec + beat * secPerBeat, durSec: Math.min(2, segBeats - beat) * secPerBeat * 0.92, gainAmp, sendAmp, pan });
              }
            } else if (pat === 'root-fifth-quarters-staccato') {
              for (let beat = 0; beat < segBeats; beat += 1) {
                events.push({
                  inst: layer.inst,
                  midi: beat % 2 === 0 ? bassMidi : fifthMidi,
                  startSec: segStartSec + beat * secPerBeat,
                  durSec: secPerBeat * 0.55,
                  gainAmp, sendAmp, pan
                });
              }
            }
          } else if (layer.role === 'comp') {
            const pat = layer.pattern || 'block-chord-beat1-held';
            const humanSec = () => (exprRng() * 2 - 1) * 0.0045;
            if (pat === 'broken-8ths-1-5-8-10' || pat === 'broken-8ths-1-5-8-10-soft' || pat === 'arp-up-8ths-1-5-8-10') {
              const seq = [p1, p5, p8, p10];
              const steps = Math.round(segBeats * 2);
              const isSoft = pat.endsWith('-soft');
              const mul = isSoft ? dbToAmp(-4) : 1;
              for (let s = 0; s < steps; s++) {
                if (isSoft && s === steps - 1) continue;
                const beatWeight = (s % 2 === 0) ? 1.03 : 0.94;
                events.push({
                  inst: layer.inst,
                  midi: seq[s % seq.length],
                  startSec: Math.max(0, segStartSec + s * 0.5 * secPerBeat + (s > 0 ? humanSec() : 0)),
                  durSec: 0.92 * secPerBeat,
                  gainAmp: gainAmp * mul * beatWeight, sendAmp, pan
                });
              }
            } else if (pat === 'arp-up-16ths-1-3-5-8') {
              const seq = [p1, p3, p5, p8];
              for (let s = 0; s < seq.length; s++) {
                events.push({
                  inst: layer.inst,
                  midi: seq[s],
                  startSec: segStartSec + s * 0.25 * secPerBeat,
                  durSec: 1.85 * secPerBeat,
                  gainAmp: gainAmp * (0.94 + s * 0.03), sendAmp, pan
                });
              }
            } else if (pat === 'arp-up-8ths-1-5-9-10-slow') {
              const seq = [p1, p5, p9, p10];
              const steps = Math.min(4, Math.round(segBeats * 2));
              for (let s = 0; s < steps; s++) {
                events.push({
                  inst: layer.inst,
                  midi: seq[s],
                  startSec: Math.max(0, segStartSec + s * 0.5 * secPerBeat + (s > 0 ? humanSec() : 0)),
                  durSec: 2.25 * secPerBeat,
                  gainAmp, sendAmp, pan
                });
              }
            } else if (pat === 'arp-up-8ths-1-5-9-sparse') {
              // bgm-letter A2：更稀疏的 1-5-9 三音慢速琶音
              const seq = [p1, p5, p9];
              for (let s = 0; s < seq.length; s++) {
                events.push({
                  inst: layer.inst,
                  midi: seq[s],
                  startSec: Math.max(0, segStartSec + s * 0.75 * secPerBeat + (s > 0 ? humanSec() : 0)),
                  durSec: 2.4 * secPerBeat,
                  gainAmp: gainAmp * 0.96, sendAmp, pan
                });
              }
            } else if (pat === 'arp-8ths-1-5-9-3-up') {
              const seq = [p1, p5, p9, p10];
              const steps = Math.round(segBeats * 2);
              for (let s = 0; s < steps; s++) {
                events.push({
                  inst: layer.inst,
                  midi: seq[s % seq.length],
                  startSec: Math.max(0, segStartSec + s * 0.5 * secPerBeat + (s > 0 ? humanSec() : 0)),
                  durSec: 0.65 * secPerBeat,
                  gainAmp, sendAmp, pan
                });
              }
            } else if (pat === 'root-beat1-fifth-beat3') {
              events.push({ inst: layer.inst, midi: bassMidi + 12, startSec: segStartSec, durSec: 0.45 * secPerBeat, gainAmp, sendAmp, pan });
              if (segBeats >= 3) {
                events.push({ inst: layer.inst, midi: fifthMidi + 12, startSec: segStartSec + 2 * secPerBeat, durSec: 0.45 * secPerBeat, gainAmp, sendAmp, pan });
              }
            } else if (pat === 'root-fifth-quarters-staccato') {
              // 修正：補齊 bgm-daily 的撥奏 comp 層（八度上移避開低音提琴頻段）
              const octUp = layer.inst === 'pizzicato' ? 12 : 0;
              for (let beat = 0; beat < segBeats; beat += 1) {
                events.push({
                  inst: layer.inst,
                  midi: (beat % 2 === 0 ? bassMidi : fifthMidi) + octUp,
                  startSec: Math.max(0, segStartSec + beat * secPerBeat + (beat > 0 ? humanSec() : 0)),
                  durSec: secPerBeat * 0.55,
                  gainAmp: gainAmp * (beat % 2 === 0 ? 1.02 : 0.92), sendAmp, pan
                });
              }
            } else if (pat === 'single-note-accent-beat1') {
              // bgm-tears A2：極簡鋼琴單音點綴（第 1 拍高聲部、偶爾第 3 拍呼應，安靜陪伴）
              const topNote = voiced[voiced.length - 1];
              events.push({
                inst: layer.inst,
                midi: topNote,
                startSec: segStartSec,
                durSec: Math.min(2.6, segDurSec * 0.85),
                gainAmp, sendAmp, pan: 0.08
              });
              if (segBeats >= 4 && voiced.length >= 2) {
                events.push({
                  inst: layer.inst,
                  midi: voiced[0] + 12,
                  startSec: segStartSec + 2 * secPerBeat,
                  durSec: 1.6 * secPerBeat,
                  gainAmp: gainAmp * 0.78, sendAmp, pan: -0.06
                });
              }
            } else if (pat === 'block-chord-beat2-beat4-soft') {
              const mul = dbToAmp(-6);
              for (const beat of [1, 3]) {
                if (beat >= segBeats) continue;
                for (let vi = 0; vi < voiced.length; vi++) {
                  const rollSec = vi * 0.018;
                  events.push({
                    inst: layer.inst,
                    midi: voiced[vi],
                    startSec: segStartSec + beat * secPerBeat + rollSec,
                    durSec: 0.52 * secPerBeat,
                    gainAmp: (gainAmp * mul) / Math.sqrt(voiced.length),
                    sendAmp, pan
                  });
                }
              }
            } else if (pat === 'block-chord-beat1-held') {
              for (let vi = 0; vi < voiced.length; vi++) {
                const rollSec = vi * 0.024;
                events.push({
                  inst: layer.inst,
                  midi: voiced[vi],
                  startSec: segStartSec + rollSec,
                  durSec: Math.max(0.5, segDurSec * 0.95 - rollSec),
                  gainAmp: gainAmp / Math.sqrt(voiced.length),
                  sendAmp, pan
                });
              }
            } else if (pat === 'waltz-root-then-chord-chord') {
              events.push({ inst: layer.inst, midi: p1, startSec: segStartSec, durSec: 1.5 * secPerBeat, gainAmp, sendAmp, pan });
              for (const beat of [1, 2]) {
                if (beat >= segBeats) continue;
                for (let vi = 0; vi < voiced.length; vi++) {
                  const rollSec = vi * 0.016;
                  events.push({
                    inst: layer.inst,
                    midi: voiced[vi],
                    startSec: segStartSec + beat * secPerBeat + rollSec,
                    durSec: 0.85 * secPerBeat,
                    gainAmp: (gainAmp * 0.72) / Math.sqrt(voiced.length),
                    sendAmp, pan
                  });
                }
              }
            } else if (pat === 'offbeat-chord') {
              for (let beat = 0.5; beat < segBeats; beat += 1) {
                for (let vi = 0; vi < Math.min(3, voiced.length); vi++) {
                  events.push({
                    inst: layer.inst,
                    midi: voiced[vi],
                    startSec: segStartSec + beat * secPerBeat + vi * 0.009,
                    durSec: 0.35 * secPerBeat,
                    gainAmp: gainAmp * 0.65,
                    sendAmp, pan
                  });
                }
              }
            }
          }
        }
      }

      // 額外對位聲部（B2 等）
      for (const ex of extraNotes) {
        const notes = parseMelodyBar(ex.bars[b] || 'R:4');
        const gA = dbToAmp(ex.gainDb) * phraseMul;
        const sA = dbToAmp(ex.sendDb);
        const p = panForInst[ex.inst] ?? 0;
        for (const n of notes) {
          events.push({
            inst: ex.inst, midi: n.midi,
            startSec: barStartSec + n.beat * secPerBeat,
            durSec: n.dur * secPerBeat * 0.95,
            gainAmp: gA, sendAmp: sA, pan: p
          });
        }
      }
    }

    barOffset += barCount;
  }

  const loopSec = barOffset * beatsPerBar * secPerBeat;
  return { events, loopSec, totalBars: barOffset };
}

// ---- 木質圖書館立體聲混響（早期反射 11/19/31/46 ms ＋ 18 ms 預延遲 ＋ 4 kHz 溫暖阻尼 ＋ 18% 交叉擴散）----
function applyStereoReverb(dryL, dryR, revL, revR, reverbSec) {
  const n = dryL.length;
  const preDelay = Math.max(1, Math.floor(0.018 * SR));
  const scale = SR / 44100;
  const combDelaysL = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.max(16, Math.round(d * scale)));
  const combDelaysR = combDelaysL.map((d) => d + Math.round(23 * scale));
  const apDelays = [225, 556, 441, 341].map((d) => Math.max(12, Math.round(d * scale)));

  // 4000 Hz 溫暖木質吸音阻尼（取代舊版 6000 Hz 偏冷金屬尾音）
  const dampAlpha = Math.min(0.95, (TWO_PI * 4000) / (SR + TWO_PI * 4000));

  function processChannel(inBuf, combDelays) {
    const out = new Float32Array(n);
    const combs = combDelays.map((len) => ({
      buf: new Float32Array(len),
      idx: 0,
      lp: 0,
      fb: Math.min(0.935, Math.pow(10, (-3 * (len / SR)) / Math.max(0.4, reverbSec)))
    }));
    const aps = apDelays.map((len) => ({ buf: new Float32Array(len), idx: 0 }));

    for (let i = 0; i < n; i++) {
      const x = i >= preDelay ? inBuf[i - preDelay] : 0;
      let sum = 0;
      for (let c = 0; c < combs.length; c++) {
        const cb = combs[c];
        const y = cb.buf[cb.idx];
        cb.lp += dampAlpha * (y - cb.lp);
        cb.buf[cb.idx] = x + cb.lp * cb.fb;
        cb.idx++;
        if (cb.idx >= cb.buf.length) cb.idx = 0;
        sum += y;
      }
      let sig = sum / combs.length;
      for (let a = 0; a < aps.length; a++) {
        const ap = aps[a];
        const bufOut = ap.buf[ap.idx];
        const y = -0.5 * sig + bufOut;
        ap.buf[ap.idx] = sig + 0.5 * bufOut;
        ap.idx++;
        if (ap.idx >= ap.buf.length) ap.idx = 0;
        sig = y;
      }
      out[i] = sig;
    }
    return out;
  }

  const wetL = processChannel(revL, combDelaysL);
  const wetR = processChannel(revR, combDelaysR);

  // 木質書架早期反射（4 組自然時間點，左右交錯微增益）
  const erTaps = [
    { d: Math.round(0.011 * SR), gL: 0.16, gR: 0.08 },
    { d: Math.round(0.019 * SR), gL: 0.07, gR: 0.14 },
    { d: Math.round(0.031 * SR), gL: 0.10, gR: 0.06 },
    { d: Math.round(0.046 * SR), gL: 0.05, gR: 0.08 }
  ];

  const mixL = new Float32Array(n);
  const mixR = new Float32Array(n);
  let erLpL = 0, erLpR = 0;
  const erAlpha = Math.min(0.95, (TWO_PI * 3400) / (SR + TWO_PI * 3400));

  for (let i = 0; i < n; i++) {
    let eL = 0, eR = 0;
    for (let t = 0; t < erTaps.length; t++) {
      const idx = i - erTaps[t].d;
      if (idx >= 0) {
        eL += revL[idx] * erTaps[t].gL + revR[idx] * (erTaps[t].gL * 0.35);
        eR += revR[idx] * erTaps[t].gR + revL[idx] * (erTaps[t].gR * 0.35);
      }
    }
    erLpL += erAlpha * (eL - erLpL);
    erLpR += erAlpha * (eR - erLpR);

    // 18% 立體聲交叉擴散，讓空間包圍感自然平滑
    const diffL = wetL[i] * 0.82 + wetR[i] * 0.18;
    const diffR = wetR[i] * 0.82 + wetL[i] * 0.18;
    mixL[i] = dryL[i] + erLpL * 0.48 + diffL * 0.48;
    mixR[i] = dryR[i] + erLpR * 0.48 + diffR * 0.48;
  }
  return { mixL, mixR };
}

// ---- 標準 RBJ 雙二階濾波器（用於母帶 EQ 與 ITU-R BS.1770 K 加權響度計算）----
function makeBiquad(type, freq, qOrS, gainDb, sampleRate) {
  const w0 = (TWO_PI * freq) / sampleRate;
  const cosW = Math.cos(w0);
  const sinW = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === 'peaking') {
    const alpha = sinW / (2 * qOrS);
    b0 = 1 + alpha * A;
    b1 = -2 * cosW;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW;
    a2 = 1 - alpha / A;
  } else if (type === 'lowshelf') {
    const alpha = (sinW / 2) * Math.sqrt((A + 1 / A) * (1 / qOrS - 1) + 2);
    const twoSqrtA = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) - (A - 1) * cosW + twoSqrtA);
    b1 = 2 * A * ((A - 1) - (A + 1) * cosW);
    b2 = A * ((A + 1) - (A - 1) * cosW - twoSqrtA);
    a0 = (A + 1) + (A - 1) * cosW + twoSqrtA;
    a1 = -2 * ((A - 1) + (A + 1) * cosW);
    a2 = (A + 1) + (A - 1) * cosW - twoSqrtA;
  } else if (type === 'highshelf') {
    const alpha = (sinW / 2) * Math.sqrt((A + 1 / A) * (1 / qOrS - 1) + 2);
    const twoSqrtA = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) + (A - 1) * cosW + twoSqrtA);
    b1 = -2 * A * ((A - 1) + (A + 1) * cosW);
    b2 = A * ((A + 1) + (A - 1) * cosW - twoSqrtA);
    a0 = (A + 1) - (A - 1) * cosW + twoSqrtA;
    a1 = 2 * ((A - 1) - (A + 1) * cosW);
    a2 = (A + 1) - (A - 1) * cosW - twoSqrtA;
  } else if (type === 'highpass') {
    const alpha = sinW / (2 * qOrS);
    b0 = (1 + cosW) / 2;
    b1 = -(1 + cosW);
    b2 = (1 + cosW) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW;
    a2 = 1 - alpha;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

function applyBiquadInPlace(buf, c) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const { b0, b1, b2, a1, a2 } = c;
  for (let i = 0; i < buf.length; i++) {
    const x0 = buf[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
    buf[i] = y0;
  }
}

// ITU-R BS.1770 K 加權近似整合響度（消除高頻清脆樂器主觀偏大聲落差）
function measureKWeightedLufs(bufL, bufR, sampleRate) {
  const shelf = makeBiquad('highshelf', 1681.97, 0.7072, 4.0, sampleRate);
  const hpf = makeBiquad('highpass', 38.135, 0.5003, 0, sampleRate);
  const n = bufL.length;

  function weightedMeanSq(buf) {
    let sx1 = 0, sx2 = 0, sy1 = 0, sy2 = 0;
    let hx1 = 0, hx2 = 0, hy1 = 0, hy2 = 0;
    let sumSq = 0;
    for (let i = 0; i < n; i++) {
      const x0 = buf[i];
      const s0 = shelf.b0 * x0 + shelf.b1 * sx1 + shelf.b2 * sx2 - shelf.a1 * sy1 - shelf.a2 * sy2;
      sx2 = sx1; sx1 = x0; sy2 = sy1; sy1 = s0;
      const h0 = hpf.b0 * s0 + hpf.b1 * hx1 + hpf.b2 * hx2 - hpf.a1 * hy1 - hpf.a2 * hy2;
      hx2 = hx1; hx1 = s0; hy2 = hy1; hy1 = h0;
      sumSq += h0 * h0;
    }
    return sumSq / Math.max(1, n);
  }

  const zL = weightedMeanSq(bufL);
  const zR = weightedMeanSq(bufR);
  const energy = zL + zR;
  return energy > 1e-12 ? (-0.691 + 10 * Math.log10(energy)) : -60;
}

// ---- 母帶處理：30 Hz HPF → 3 段圖書館母帶 EQ → 2:1 壓縮 → K 加權 -18.0 LUFS 正規化 → -1.2 dBTP 限制器 ----
function masterBus(inL, inR) {
  const n = inL.length;
  const outL = new Float32Array(n);
  const outR = new Float32Array(n);

  // 1. 30 Hz 一階高通
  const rc = 1 / (TWO_PI * 30);
  const dt = 1 / SR;
  const hpAlpha = rc / (rc + dt);
  let prevInL = 0, prevOutL = 0, prevInR = 0, prevOutR = 0;
  for (let i = 0; i < n; i++) {
    const yL = hpAlpha * (prevOutL + inL[i] - prevInL);
    const yR = hpAlpha * (prevOutR + inR[i] - prevInR);
    prevInL = inL[i]; prevOutL = yL;
    prevInR = inR[i]; prevOutR = yR;
    outL[i] = yL;
    outR[i] = yR;
  }

  // 2. 溫潤圖書館 3 段母帶 EQ（暖低頻 +1.2 dB @190Hz、去刺耳 -2.2 dB @2.7kHz、細緻空氣感 +0.8 dB @9.5kHz）
  const eqLow = makeBiquad('lowshelf', 190, 0.72, 1.2, SR);
  const eqMid = makeBiquad('peaking', 2700, 1.1, -2.2, SR);
  const eqAir = makeBiquad('highshelf', 9500, 0.72, 0.8, SR);
  applyBiquadInPlace(outL, eqLow); applyBiquadInPlace(outR, eqLow);
  applyBiquadInPlace(outL, eqMid); applyBiquadInPlace(outR, eqMid);
  applyBiquadInPlace(outL, eqAir); applyBiquadInPlace(outR, eqAir);

  // 3. 溫和 2:1 黏合壓縮（門檻 -20 dBFS、起音 30 ms、釋放 250 ms）
  const thresh = dbToAmp(-20);
  const atkCoef = Math.exp(-1 / (0.03 * SR));
  const relCoef = Math.exp(-1 / (0.25 * SR));
  let env = 0;
  for (let i = 0; i < n; i++) {
    const level = Math.max(Math.abs(outL[i]), Math.abs(outR[i]));
    env = level > env ? (atkCoef * env + (1 - atkCoef) * level) : (relCoef * env + (1 - relCoef) * level);
    let g = 1;
    if (env > thresh) {
      const overDb = 20 * Math.log10(env / thresh);
      const reducedDb = overDb * 0.5;
      g = dbToAmp(reducedDb - overDb);
    }
    outL[i] *= g;
    outR[i] *= g;
  }

  // 4. K 加權響度正規化至 -18.0 LUFS ＋ 軟限幅上限 -1.2 dBTP（留給 AAC 轉碼安全餘裕）
  const currentLufs = measureKWeightedLufs(outL, outR, SR);
  const gainToTarget = dbToAmp(-18.0 - currentLufs);
  const peakLimit = dbToAmp(-1.2);

  let maxPeak = 0;
  for (let i = 0; i < n; i++) {
    let l = outL[i] * gainToTarget;
    let r = outR[i] * gainToTarget;
    if (Math.abs(l) > peakLimit) l = Math.sign(l) * (peakLimit * Math.tanh(Math.abs(l) / peakLimit));
    if (Math.abs(r) > peakLimit) r = Math.sign(r) * (peakLimit * Math.tanh(Math.abs(r) / peakLimit));
    outL[i] = l;
    outR[i] = r;
    maxPeak = Math.max(maxPeak, Math.abs(l), Math.abs(r));
  }

  const finalLufs = measureKWeightedLufs(outL, outR, SR);
  const finalPeakDb = 20 * Math.log10(maxPeak + 1e-9);
  return { outL, outR, finalLufs, finalPeakDb };
}

function encodeWav16Stereo(L, R, sampleRate) {
  const numSamples = L.length;
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    const sL = Math.max(-1, Math.min(1, L[i]));
    const sR = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE(Math.round(sL * 32767), off);
    buf.writeInt16LE(Math.round(sR * 32767), off + 2);
    off += 4;
  }
  return buf;
}

// ---- 主迴圈：雙遍無縫循環渲染全部 15 首曲目 ----
const trackMap = new Map(score.tracks.map((t) => [t.id, t]));
const report = [];

for (let ti = 0; ti < score.tracks.length; ti++) {
  const track = score.tracks[ti];
  if (onlyId && track.id !== onlyId) continue;

  const t0 = Date.now();
  const { events, loopSec, totalBars } = buildTrackEvents(track, trackMap);
  const loopSamples = Math.round(loopSec * SR);
  const totalSamples = loopSamples * 2 + Math.ceil((track.reverbSec + 1) * SR);

  const dryL = new Float32Array(totalSamples);
  const dryR = new Float32Array(totalSamples);
  const revL = new Float32Array(totalSamples);
  const revR = new Float32Array(totalSamples);
  const rng = makeRng(20261201 + ti * 7919);

  // 雙遍連續渲染（Pass 1 + Pass 2）
  for (let pass = 0; pass < 2; pass++) {
    const offsetSec = pass * loopSec;
    for (const ev of events) {
      renderNote(dryL, dryR, revL, revR, {
        ...ev,
        startSec: ev.startSec + offsetSec,
        rng
      });
    }
  }

  const { mixL, mixR } = applyStereoReverb(dryL, dryR, revL, revR, track.reverbSec || 2.0);
  // 精確截取第二遍（已含第一遍自然混響尾音，達成零斷點循環）
  const pass2L = mixL.subarray(loopSamples, loopSamples * 2);
  const pass2R = mixR.subarray(loopSamples, loopSamples * 2);

  const { outL, outR, finalLufs, finalPeakDb } = masterBus(pass2L, pass2R);
  const wavBuf = encodeWav16Stereo(outL, outR, SR);
  const outPath = join(outDir, `${track.id}.wav`);
  writeFileSync(outPath, wavBuf);

  const entry = {
    id: track.id,
    title: track.title,
    bars: totalBars,
    durationSec: Number(loopSec.toFixed(2)),
    lufsApprox: Number(finalLufs.toFixed(2)),
    peakDb: Number(finalPeakDb.toFixed(2)),
    wavBytes: wavBuf.length,
    elapsedMs: Date.now() - t0
  };
  report.push(entry);
  console.log(`RENDERED ${entry.id} | ${entry.durationSec}s (${entry.bars} bars) | ${entry.lufsApprox} LUFS | peak ${entry.peakDb} dBTP | ${(entry.wavBytes / 1048576).toFixed(2)} MB | ${entry.elapsedMs}ms`);
}

writeFileSync(join(outDir, 'render-report.json'), JSON.stringify({ sampleRate: SR, tracks: report }, null, 2), 'utf8');
