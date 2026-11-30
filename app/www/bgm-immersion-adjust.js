// bgm-immersion-adjust.js — 調整 BGM 時的沉浸式聚焦
// 拖曳任一 BGM 音量滑桿時：voice/fx/type 短暫退居背景、BGM 以較慢的平滑跟手，
// 曲目膠囊與滑桿列出現柔和脈動；停止操作 0.9 秒後自動還原。
// 全域沉浸模式（immersion:changed）開啟時持續維持同一聚焦，讓音景不退場。

import { claudeBus } from './event-bus.js';

const SMOOTH_ADJUST = 0.14;
const RELEASE_MS = 900;
const SLIDER_IDS = ['vnBgmVolume', 'vnPopBgmVol', 'vnBgmBoxVol'];

export function bindImmersiveBgmVolume({ audioBus, bgmPlayer, doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!doc || !audioBus || !bgmPlayer) return () => {};
  let releaseTimer = 0;
  let active = false;
  let cinematicFocus = false;
  const applyFocus = () => { try { audioBus.setFocus(active || cinematicFocus); } catch (_) {} };

  const quick = doc.getElementById('vnPopBgmVol');
  let trackLabel = null;
  if (quick && quick.parentElement && !doc.getElementById('vnPopBgmVolTrack')) {
    trackLabel = doc.createElement('small');
    trackLabel.id = 'vnPopBgmVolTrack';
    trackLabel.className = 'vn-bgm-vol-track';
    quick.parentElement.appendChild(trackLabel);
  } else if (quick) {
    trackLabel = doc.getElementById('vnPopBgmVolTrack');
  }
  if (trackLabel) {
    const title = bgmPlayer.getSnapshot().activeTrackTitle;
    trackLabel.textContent = title ? `🎵 ${title}` : '';
  }

  const setActive = (on) => {
    if (on === active) return;
    active = on;
    applyFocus();
    try { audioBus.setLevel('bgm', bgmPlayer.getSnapshot().volume, on ? SMOOTH_ADJUST : undefined); } catch (_) {}
    const pill = doc.getElementById('vnBgmNowPlayingBtn');
    if (pill) pill.classList.toggle('is-tuning', on);
    for (const id of SLIDER_IDS) {
      const el = doc.getElementById(id);
      if (!el) continue;
      const row = el.closest('.vn-audio-row, .vn-audio-pop-vol, .vn-bgm-jukebox-vol') || el.parentElement;
      if (row) row.classList.toggle('is-tuning', on);
    }
  };

  const scheduleRelease = () => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => setActive(false), RELEASE_MS);
  };
  const begin = () => {
    clearTimeout(releaseTimer);
    setActive(true);
  };

  const offs = [];
  for (const id of SLIDER_IDS) {
    const el = doc.getElementById(id);
    if (!el) continue;
    const listen = (type, fn) => {
      el.addEventListener(type, fn, { passive: true });
      offs.push(() => el.removeEventListener(type, fn));
    };
    listen('pointerdown', begin);
    listen('keydown', begin);
    listen('focus', begin);
    listen('input', () => { begin(); scheduleRelease(); });
    listen('change', scheduleRelease);
    listen('pointerup', scheduleRelease);
    listen('blur', scheduleRelease);
  }

  const offSub = bgmPlayer.subscribe(() => {
    const snap = bgmPlayer.getSnapshot();
    if (trackLabel) trackLabel.textContent = snap.activeTrackTitle ? `🎵 ${snap.activeTrackTitle}` : '';
    if (active) {
      try { audioBus.setLevel('bgm', snap.volume, SMOOTH_ADJUST); } catch (_) {}
    }
  });

  // 全域沉浸模式：與滑桿聚焦共用同一個 focus 狀態，互不覆蓋。
  const offImmersion = claudeBus.on('immersion:changed', (payload) => {
    cinematicFocus = Boolean(payload?.enabled);
    applyFocus();
  });

  return () => {
    clearTimeout(releaseTimer);
    for (const off of offs) off();
    try { offImmersion(); } catch (_) {}
    try { offSub(); } catch (_) {}
  };
}
