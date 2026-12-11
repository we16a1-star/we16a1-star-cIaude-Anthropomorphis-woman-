/**
 * wait-label.js — 等待回覆階段提示與情緒表情（純函式）
 *
 * Ported from AnimaVN (MIT License, Copyright (c) 2026 JayziLi)
 * Source: frontend/src/debug/vn/waitLabel.ts
 */

export const WAIT_STAGES = Object.freeze([
  { fromMs: 15_000, face: '(・_・;)' },
  { fromMs: 60_000, face: '(；´Д｀)' },
]);

/**
 * 依等待毫秒數與思考狀態回傳等待提示字串（含秒數與漸進顏文字）。
 */
export function formatWaitLabel(elapsedMs = 0, { thinking = false, lang = 'zh' } = {}) {
  const sec = Math.max(0, Math.floor(Number(elapsedMs || 0) / 1000));
  const isEn = lang === 'en';
  if (thinking) {
    return isEn ? `Thinking… ${sec}s` : `正在思考… ${sec}s`;
  }
  let face = '';
  for (const stage of WAIT_STAGES) {
    if (elapsedMs >= stage.fromMs) face = stage.face;
  }
  const base = isEn ? `Composing reply… ${sec}s` : `正在組織語言… ${sec}s`;
  return face ? `${base} ${face}` : base;
}

if (typeof window !== 'undefined') {
  window.__waitLabel = { WAIT_STAGES, formatWaitLabel };
}
