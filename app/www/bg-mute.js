// bg-mute.js — 背景靜音設定（切換到背景時自動靜音所有聲音）
// 主程序以 webContents.setAudioMuted 處理畫面音訊；本模組負責設定 UI、偏好持久化，
// 並在背景時停止語音合成（speechSynthesis 不受 webContents 靜音影響）。

const STORAGE_KEY = 'claude_novel_mute_on_background_v1';
const DEFAULT_ENABLED = true;

function bridge() {
  return typeof window !== 'undefined' && window.claudeDesktop ? window.claudeDesktop : null;
}

export async function getBackgroundMutePreference() {
  const b = bridge();
  if (b && typeof b.getBackgroundMute === 'function') {
    try { return !!await b.getBackgroundMute(); } catch (_) {}
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === null ? DEFAULT_ENABLED : raw === 'true';
  } catch (_) { return DEFAULT_ENABLED; }
}

export async function setBackgroundMutePreference(enabled) {
  const next = !!enabled;
  try { localStorage.setItem(STORAGE_KEY, String(next)); } catch (_) {}
  const b = bridge();
  if (b && typeof b.setBackgroundMute === 'function') {
    try { await b.setBackgroundMute(next); } catch (_) {}
  }
  return next;
}

export function createBackgroundMuteRow(t) {
  const label = document.createElement('label');
  label.className = 'vn-voice-subcheck';
  label.title = t('切換到背景時自動靜音所有聲音');
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.id = 'vnBackgroundMuteToggle';
  label.append(cb, document.createTextNode(' ' + t('背景時靜音')));
  const row = document.createElement('div');
  row.className = 'vn-audio-row';
  row.append(label);
  return row;
}

export function bindBackgroundMuteSettings({ audioCoordinator } = {}) {
  const cb = document.getElementById('vnBackgroundMuteToggle');
  let enabled = DEFAULT_ENABLED;
  const stopVoiceIfBackground = () => {
    if (!enabled) return;
    const hidden = typeof document !== 'undefined' && document.hidden;
    const blurred = typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus();
    if (hidden || blurred) {
      try { audioCoordinator && audioCoordinator.voice && audioCoordinator.voice.stop(); } catch (_) {}
    }
  };
  void getBackgroundMutePreference().then(v => {
    enabled = v;
    if (cb) cb.checked = v;
    stopVoiceIfBackground();
  });
  if (cb) {
    cb.onchange = () => {
      enabled = cb.checked;
      void setBackgroundMutePreference(enabled);
      stopVoiceIfBackground();
    };
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', stopVoiceIfBackground);
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', stopVoiceIfBackground);
      window.addEventListener('focus', stopVoiceIfBackground);
    }
  }
}
