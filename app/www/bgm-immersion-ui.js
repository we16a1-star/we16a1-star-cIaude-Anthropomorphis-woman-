/**
 * bgm-immersion-ui.js — 沉浸式 Galgame 音樂鑑賞室（Music Room）與自動帶入系統
 *
 * 1. 首次使用者互動自動解鎖 Web Audio，柔和淡入目前劇情／角色專屬配樂。
 * 2. 故事畫面下方提供「🎵 正在播放」微膠囊；點開為完整 Galgame 音樂鑑賞室：
 *    - 頁首紋章／女主主題縮圖、即時音頻等化律動與播放進度條
 *    - 分類頁籤（全部／主線時段／劇情事件／女主專屬）、25 首原創曲切換
 *    - 播放模式切換（單曲循環／順序播放／隨機播放）、上一首／暫停／下一首
 *    - 場景環境音、Galgame 互動音效快捷開關與自訂本機音檔匯入
 */

import { claudeBus } from './event-bus.js';

const HEROINE_ART_MAP = Object.freeze({
  'bgm-heroine-gpt': 'assets/ai-girls/stage/gpt_dragon.webp',
  'bgm-heroine-gpt-astra': 'assets/ai-girls/stage/gpt_dragon_astra.webp',
  'bgm-heroine-deepseek': 'assets/ai-girls/stage/deepseek_whale.webp',
  'bgm-heroine-gemini': 'assets/ai-girls/stage/gemini_starcat.webp',
  'bgm-heroine-qwen': 'assets/ai-girls/stage/qwen_fan.webp',
  'bgm-heroine-kimi': 'assets/ai-girls/stage/kimi_prism.webp',
  'bgm-heroine-grok': 'assets/ai-girls/stage/grok_vampaxe.webp',
  'bgm-heroine-glm': 'assets/ai-girls/stage/glm_z.webp'
});

const PLAY_MODE_LABELS = Object.freeze({
  'loop-one': '🔁 單曲循環',
  'sequence': '📜 順序播放',
  'shuffle': '🔀 隨機播放'
});

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function mountBgmImmersionUi({ bgmPlayer, ambienceEngine, audioBus, getUiLanguage = () => 'zh' } = {}) {
  if (typeof document === 'undefined' || !bgmPlayer) return null;
  if (document.getElementById('vnBgmNowPlayingBtn')) return document.getElementById('vnBgmNowPlayingBtn');

  let unlockedOnce = false;
  let waitTimer = 0;
  let activeCategory = 'all';
  let progressTimer = 0;

  // 1. 首次任意點擊／按鍵互動自動解鎖並柔和淡入當前配樂
  const unlockAndFadeIn = () => {
    if (unlockedOnce) return;
    unlockedOnce = true;
    try {
      audioBus?.unlock?.();
      audioBus?.setActive?.(true);
    } catch (_) {}
    const tab = document.getElementById('tab-story');
    const isOpening = tab?.classList.contains('story-empty') || tab?.classList.contains('g43-story-opening');
    const activeHeroine = document.getElementById('profileCharacterName')?.textContent?.trim() || '';
    if (activeHeroine) bgmPlayer.setHeroine?.(activeHeroine);
    if (isOpening) {
      bgmPlayer.setScene('title');
    } else {
      const sceneKey = document.querySelector('#tab-story .vn-stage')?.dataset?.sceneKey || 'default';
      bgmPlayer.setScene(sceneKey);
    }
    if (bgmPlayer.getSnapshot().enabled) {
      void bgmPlayer.syncPlayback();
    }
    try { ambienceEngine?.sync?.(); } catch (_) {}
    syncUi();
  };

  window.addEventListener('pointerdown', unlockAndFadeIn, { once: true, passive: true });
  window.addEventListener('keydown', unlockAndFadeIn, { once: true, passive: true });

  // 2. 監看開局與結局切換
  const storyTab = document.getElementById('tab-story');
  if (storyTab && typeof MutationObserver === 'function') {
    let wasOpening = storyTab.classList.contains('story-empty') || storyTab.classList.contains('g43-story-opening');
    let wasEnding = storyTab.classList.contains('story-ending');
    new MutationObserver(() => {
      const nowEnding = storyTab.classList.contains('story-ending');
      if (nowEnding !== wasEnding) {
        if (nowEnding) bgmPlayer.setEvent('ending');
        else bgmPlayer.clearEvent();
        wasEnding = nowEnding;
      }
      const nowOpening = storyTab.classList.contains('story-empty') || storyTab.classList.contains('g43-story-opening');
      if (wasOpening && !nowOpening) {
        const activeHeroine = document.getElementById('profileCharacterName')?.textContent?.trim() || '';
        if (activeHeroine) bgmPlayer.setHeroine?.(activeHeroine);
        const sceneKey = document.querySelector('#tab-story .vn-stage')?.dataset?.sceneKey || 'default';
        bgmPlayer.setScene(sceneKey);
        if (bgmPlayer.getSnapshot().enabled) void bgmPlayer.syncPlayback();
      } else if (!wasOpening && nowOpening) {
        bgmPlayer.setScene('title');
        if (bgmPlayer.getSnapshot().enabled) void bgmPlayer.syncPlayback();
      }
      wasOpening = nowOpening;
    }).observe(storyTab, { attributes: true, attributeFilter: ['class'] });
  }

  // 3. 監看 AI 等待狀態：等待超過 1.8 秒柔和切換《羽毛筆書寫中》
  const choicesEl = document.getElementById('choices');
  if (choicesEl && typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      const loading = Boolean(choicesEl.querySelector('.loading-dot'));
      clearTimeout(waitTimer);
      if (loading) {
        waitTimer = setTimeout(() => {
          if (choicesEl.querySelector('.loading-dot')) bgmPlayer.setWaiting(true);
        }, 1800);
      } else {
        bgmPlayer.setWaiting(false);
      }
    }).observe(choicesEl, { childList: true, subtree: true });
  }

  // 4. 訂閱回合故事脈絡與女主切換事件
  claudeBus.on('turn:applied', (payload) => {
    bgmPlayer.setWaiting(false);
    if (typeof bgmPlayer.applyStoryContext === 'function') {
      bgmPlayer.applyStoryContext(payload || {});
    } else if (payload?.emotion) {
      bgmPlayer.applyStoryEmotion(payload.emotion);
    }
    if (ambienceEngine && payload) {
      const text = String(payload.narration || '');
      if (/(雨夜|暴雨|雷雨|窗外.{0,6}雨聲|淅淅瀝瀝|雨滴.{0,6}敲窗)/.test(text)) {
        try { ambienceEngine.setScene?.('rainy-night'); } catch (_) {}
      } else if (payload.isNight) {
        try { ambienceEngine.setScene?.('night'); } catch (_) {}
      }
    }
  });
  const syncHeroineBgm = (ev) => {
    const name = ev?.detail?.name || document.getElementById('profileCharacterName')?.textContent?.trim() || '';
    bgmPlayer.setHeroine?.(name);
    syncUi();
  };
  window.addEventListener('heroine:changed', syncHeroine);
  window.addEventListener('heroine:variant-changed', syncHeroine);
  document.getElementById('modelSelect')?.addEventListener('change', syncHeroine);

  // 5. 掛載底部膠囊與 Galgame 音樂鑑賞室浮窗
  const statusBar = document.querySelector('#tab-story .story-tool-status');
  const host = statusBar || document.querySelector('#tab-story .game-screen');
  if (!host) return null;

  const pill = document.createElement('button');
  pill.id = 'vnBgmNowPlayingBtn';
  pill.type = 'button';
  pill.className = 'vn-bgm-now-pill';
  pill.setAttribute('aria-expanded', 'false');
  pill.title = '開啟 Galgame 音樂鑑賞室（切換二十五首原創配樂、播放模式與自訂音樂）';
  host.appendChild(pill);

  const drawer = document.createElement('div');
  drawer.id = 'vnBgmJukeboxPopover';
  drawer.className = 'vn-bgm-jukebox vn-music-room';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-label', '圖書館音樂鑑賞室');
  drawer.hidden = true;
  drawer.innerHTML = `
<div class="vn-bgm-jukebox-head">
  <strong>🎵 圖書館音樂鑑賞室 · Music Room</strong>
  <button id="vnBgmJukeboxClose" type="button" aria-label="關閉音樂鑑賞室">✕</button>
</div>
<div class="vn-mr-hero">
  <img id="vnMrArtImg" class="vn-mr-art" src="assets/ui-music-room-crest.webp" alt="唱片紋章">
  <div class="vn-mr-meta">
    <div class="vn-mr-title-row">
      <strong id="vnMrNowTitle">書頁之間（主題曲）</strong>
      <span id="vnMrEq" class="vn-bgm-eq vn-mr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <small id="vnMrNowMood">開局與門廊</small>
    <div class="vn-mr-progress-row">
      <div class="vn-mr-progress-track"><span id="vnMrProgressFill" class="vn-mr-progress-fill"></span></div>
      <span id="vnMrTimeText" class="vn-mr-time">00:00 / 00:00</span>
    </div>
    <div class="vn-mr-transport">
      <button id="vnMrPrevBtn" type="button" title="上一首">⏮</button>
      <button id="vnMrPlayPauseBtn" type="button" title="播放 / 暫停">▶</button>
      <button id="vnMrNextBtn" type="button" title="下一首">⏭</button>
      <button id="vnMrPlayModeBtn" type="button" class="vn-mr-mode-btn">🔁 單曲循環</button>
    </div>
  </div>
</div>
<div class="vn-bgm-jukebox-toggles">
  <label class="bg-atmo-check"><input id="vnBgmBoxEnable" type="checkbox"><span>啟用背景音樂（自動隨場景柔和淡入）</span></label>
  <label class="bg-atmo-check"><input id="vnBgmBoxEmotion" type="checkbox"><span>隨劇情情境與情緒自動配樂（事件／時段／情緒）</span></label>
  <label class="bg-atmo-check"><input id="vnBgmBoxSfx" type="checkbox" checked><span>啟用 Galgame 介面與劇情互動音效</span></label>
  <label class="vn-bgm-jukebox-vol">音樂音量
    <input id="vnBgmBoxVol" type="range" min="0" max="100" step="5">
    <span id="vnBgmBoxVolVal">62%</span>
  </label>
  <div class="vn-bgm-ambience-box">
    <label class="vn-bgm-ambience-row"><span>🌿 場景環境音</span>
      <select id="vnBgmBoxAmbMode" aria-label="場景環境音模式">
        <option value="auto">自動（雨夜細雨／夜間壁爐）</option>
        <option value="library">古籍書庫靜謐微風</option>
        <option value="breeze">窗邊晨風</option>
        <option value="rain">雨夜細雨（常駐）</option>
        <option value="fireplace">古籍室壁爐（常駐）</option>
        <option value="off">關閉</option>
      </select>
    </label>
    <label class="vn-bgm-jukebox-vol">環境音量
      <input id="vnBgmBoxAmbVol" type="range" min="0" max="100" step="5">
      <span id="vnBgmBoxAmbVolVal">42%</span>
    </label>
  </div>
</div>
<div class="vn-mr-tabs" id="vnMrCategoryTabs" role="tablist" aria-label="配樂分類篩選">
  <button type="button" role="tab" class="vn-mr-tab is-active" data-cat="all">全部 (26)</button>
  <button type="button" role="tab" class="vn-mr-tab" data-cat="main">主線時段</button>
  <button type="button" role="tab" class="vn-mr-tab" data-cat="event">劇情事件</button>
  <button type="button" role="tab" class="vn-mr-tab" data-cat="heroine">女主專屬</button>
</div>
<div class="vn-bgm-jukebox-actions">
  <button id="vnBgmBoxAutoBtn" type="button">↺ 跟隨劇情自動配樂</button>
  <button id="vnBgmBoxUploadBtn" type="button">⬆ 匯入自訂音樂</button>
  <input id="vnBgmBoxUploadFile" type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" hidden>
</div>
<div id="vnBgmTrackList" class="vn-bgm-track-list"></div>
<p class="note vn-bgm-jukebox-status" id="vnBgmBoxStatus" role="status" aria-live="polite"></p>`;
  document.querySelector('#tab-story .game-screen')?.appendChild(drawer);

  // 電影感切曲浮標
  const toast = document.createElement('div');
  toast.id = 'vnBgmNowToast';
  toast.className = 'vn-bgm-now-toast';
  toast.setAttribute('aria-live', 'polite');
  toast.setAttribute('aria-atomic', 'true');
  toast.innerHTML = `<span class="vn-bgm-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="vn-bgm-now-toast-text"></span>`;
  document.querySelector('#tab-story .vn-stage')?.appendChild(toast);
  const toastText = toast.querySelector('.vn-bgm-now-toast-text');
  let toastTimer = 0;
  let lastToastedTrackId = '';

  function showTrackToast(title, trackId) {
    if (!title || !trackId || trackId === lastToastedTrackId) return;
    lastToastedTrackId = trackId;
    if (toastText) toastText.textContent = title;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  const closeBtn = drawer.querySelector('#vnBgmJukeboxClose');
  const artImg = drawer.querySelector('#vnMrArtImg');
  const heroTitleEl = drawer.querySelector('#vnMrNowTitle');
  const heroMoodEl = drawer.querySelector('#vnMrNowMood');
  const eqEl = drawer.querySelector('#vnMrEq');
  const progFill = drawer.querySelector('#vnMrProgressFill');
  const timeTextEl = drawer.querySelector('#vnMrTimeText');
  const prevBtn = drawer.querySelector('#vnMrPrevBtn');
  const playPauseBtn = drawer.querySelector('#vnMrPlayPauseBtn');
  const nextBtn = drawer.querySelector('#vnMrNextBtn');
  const playModeBtn = drawer.querySelector('#vnMrPlayModeBtn');
  const tabsWrap = drawer.querySelector('#vnMrCategoryTabs');
  const enBox = drawer.querySelector('#vnBgmBoxEnable');
  const emoBox = drawer.querySelector('#vnBgmBoxEmotion');
  const sfxBox = drawer.querySelector('#vnBgmBoxSfx');
  const volRange = drawer.querySelector('#vnBgmBoxVol');
  const volVal = drawer.querySelector('#vnBgmBoxVolVal');
  const ambModeSel = drawer.querySelector('#vnBgmBoxAmbMode');
  const ambVolRange = drawer.querySelector('#vnBgmBoxAmbVol');
  const ambVolVal = drawer.querySelector('#vnBgmBoxAmbVolVal');
  const autoBtn = drawer.querySelector('#vnBgmBoxAutoBtn');
  const uploadBtn = drawer.querySelector('#vnBgmBoxUploadBtn');
  const uploadFile = drawer.querySelector('#vnBgmBoxUploadFile');
  const listEl = drawer.querySelector('#vnBgmTrackList');
  const statusEl = drawer.querySelector('#vnBgmBoxStatus');

  function updateProgressBar() {
    if (drawer.hidden) return;
    const prog = typeof bgmPlayer.getPlaybackProgress === 'function'
      ? bgmPlayer.getPlaybackProgress()
      : { currentSec: 0, durationSec: 0, ratio: 0, playing: false };
    if (progFill) progFill.style.width = `${Math.round((prog.ratio || 0) * 1000) / 10}%`;
    if (timeTextEl) timeTextEl.textContent = `${formatTime(prog.currentSec)} / ${formatTime(prog.durationSec)}`;
  }

  function startProgressPolling() {
    clearInterval(progressTimer);
    updateProgressBar();
    progressTimer = setInterval(updateProgressBar, 500);
  }

  function stopProgressPolling() {
    clearInterval(progressTimer);
    progressTimer = 0;
  }

  function renderTrackList(snap) {
    if (!listEl) return;
    listEl.replaceChildren();
    const allTracks = bgmPlayer.listDistinctTracks();
    const filtered = activeCategory === 'all'
      ? allTracks
      : allTracks.filter((t) => t.key === '__custom__' || t.category === activeCategory);

    for (const track of filtered) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = snap.activeTrackId === track.id || (snap.manualTrackKey && snap.manualTrackKey === track.key);
      btn.className = 'vn-bgm-track-item' + (isActive ? ' is-active' : '');
      btn.innerHTML = `<span class="vn-bgm-track-title"></span><small></small>`;
      btn.querySelector('.vn-bgm-track-title').textContent = `${isActive && snap.isPlaying ? '♪ ' : ''}${track.title}`;
      btn.querySelector('small').textContent = track.mood || '';
      btn.onclick = () => {
        unlockedOnce = true;
        try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
        bgmPlayer.setManualTrack(track.key);
        if (statusEl) statusEl.textContent = `已切換為「${track.title}」（按「跟隨劇情自動配樂」可恢復自動）`;
      };
      listEl.appendChild(btn);
    }
  }

  function syncUi() {
    const snap = bgmPlayer.getSnapshot();
    const isEn = getUiLanguage() === 'en';
    if (!snap.enabled) {
      pill.textContent = isEn ? '♪ BGM Off' : '🎵 配樂：關';
      pill.classList.remove('is-playing');
    } else if (snap.isPlaying) {
      pill.textContent = `🎵 ${snap.activeTrackTitle || (isEn ? 'Playing' : '播放中')}`;
      pill.classList.add('is-playing');
      showTrackToast(snap.activeTrackTitle, snap.activeTrackId);
    } else {
      pill.textContent = isEn ? '🎵 Tap to Play BGM' : `🎵 ${snap.activeTrackTitle || '點擊開啟配樂'}`;
      pill.classList.remove('is-playing');
    }
    if (heroTitleEl) heroTitleEl.textContent = snap.activeTrackTitle || '書頁之間（主題曲）';
    if (heroMoodEl) heroMoodEl.textContent = snap.activeTrackMood || '圖書館精選原創配樂';
    if (artImg) artImg.src = HEROINE_ART_MAP[snap.activeTrackId] || 'assets/ui-music-room-crest.webp';
    if (eqEl) eqEl.classList.toggle('is-playing', Boolean(snap.enabled && snap.isPlaying));
    if (playPauseBtn) playPauseBtn.textContent = (snap.enabled && snap.isPlaying) ? '⏸' : '▶';
    if (playModeBtn) playModeBtn.textContent = PLAY_MODE_LABELS[snap.playMode] || PLAY_MODE_LABELS['loop-one'];

    if (enBox) enBox.checked = snap.enabled;
    if (emoBox) emoBox.checked = snap.emotionReactive;
    if (sfxBox && window.__vnSfx) sfxBox.checked = window.__vnSfx.isEnabled();
    const pct = Math.round((snap.volume ?? 0.62) * 100);
    if (volRange) volRange.value = String(pct);
    if (volVal) volVal.textContent = `${pct}%`;
    if (ambienceEngine && typeof ambienceEngine.getPreference === 'function') {
      const aPref = ambienceEngine.getPreference();
      if (ambModeSel) ambModeSel.value = aPref.mode || 'auto';
      const aPct = Math.round((aPref.volume ?? 0.42) * 100);
      if (ambVolRange) ambVolRange.value = String(aPct);
      if (ambVolVal) ambVolVal.textContent = `${aPct}%`;
    }
    if (autoBtn) autoBtn.disabled = !snap.manualTrackKey;
    if (!drawer.hidden) {
      renderTrackList(snap);
      updateProgressBar();
    }
  }

  pill.onclick = (e) => {
    e.stopPropagation();
    unlockedOnce = true;
    try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
    if (bgmPlayer.getSnapshot().enabled && !bgmPlayer.getSnapshot().isPlaying) {
      void bgmPlayer.syncPlayback();
    }
    const nextOpen = drawer.hidden;
    drawer.hidden = !nextOpen;
    pill.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    if (nextOpen) {
      renderTrackList(bgmPlayer.getSnapshot());
      startProgressPolling();
    } else {
      stopProgressPolling();
    }
  };

  if (closeBtn) closeBtn.onclick = () => {
    drawer.hidden = true;
    pill.setAttribute('aria-expanded', 'false');
    stopProgressPolling();
  };

  if (prevBtn) prevBtn.onclick = () => {
    unlockedOnce = true;
    try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
    bgmPlayer.prevTrack?.();
  };
  if (nextBtn) nextBtn.onclick = () => {
    unlockedOnce = true;
    try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
    bgmPlayer.nextTrack?.();
  };
  if (playPauseBtn) playPauseBtn.onclick = () => {
    unlockedOnce = true;
    try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
    const snap = bgmPlayer.getSnapshot();
    bgmPlayer.updatePreference({ enabled: !(snap.enabled && snap.isPlaying) });
  };
  if (playModeBtn) playModeBtn.onclick = () => {
    const nextMode = bgmPlayer.cyclePlayMode?.();
    if (statusEl && nextMode) {
      statusEl.textContent = `播放模式已切換為「${PLAY_MODE_LABELS[nextMode] || nextMode}」。`;
    }
  };
  if (tabsWrap) {
    tabsWrap.addEventListener('click', (ev) => {
      const tab = ev.target?.closest?.('.vn-mr-tab');
      if (!tab) return;
      activeCategory = tab.dataset.cat || 'all';
      for (const node of tabsWrap.querySelectorAll('.vn-mr-tab')) {
        node.classList.toggle('is-active', node === tab);
      }
      renderTrackList(bgmPlayer.getSnapshot());
    });
  }

  if (enBox) enBox.onchange = () => {
    unlockedOnce = true;
    bgmPlayer.updatePreference({ enabled: enBox.checked });
  };
  if (emoBox) emoBox.onchange = () => {
    bgmPlayer.updatePreference({ emotionReactive: emoBox.checked });
  };
  if (sfxBox) sfxBox.onchange = () => {
    if (window.__vnSfx) {
      window.__vnSfx.setEnabled(sfxBox.checked);
      if (sfxBox.checked) window.__vnSfx.play('select');
    }
  };
  if (volRange) volRange.oninput = () => {
    const v = Math.max(0, Math.min(100, Number(volRange.value) || 0)) / 100;
    if (volVal) volVal.textContent = `${Math.round(v * 100)}%`;
    bgmPlayer.updatePreference({ volume: v });
  };
  if (ambModeSel && ambienceEngine) ambModeSel.onchange = () => {
    unlockedOnce = true;
    try { audioBus?.unlock?.(); audioBus?.setActive?.(true); } catch (_) {}
    ambienceEngine.updatePreference?.({ mode: ambModeSel.value });
    if (statusEl) statusEl.textContent = `場景環境音已切換為「${ambModeSel.selectedOptions?.[0]?.textContent || ambModeSel.value}」。`;
  };
  if (ambVolRange && ambienceEngine) ambVolRange.oninput = () => {
    const v = Math.max(0, Math.min(100, Number(ambVolRange.value) || 0)) / 100;
    if (ambVolVal) ambVolVal.textContent = `${Math.round(v * 100)}%`;
    ambienceEngine.updatePreference?.({ volume: v });
  };
  if (autoBtn) autoBtn.onclick = () => {
    bgmPlayer.clearManualTrack();
    if (statusEl) statusEl.textContent = '已恢復依劇情時段與情緒自動切換配樂。';
  };
  if (uploadBtn && uploadFile) {
    uploadBtn.onclick = () => uploadFile.click();
    uploadFile.onchange = async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (statusEl) statusEl.textContent = `正在載入自訂音樂「${file.name}」…`;
      try {
        const res = await bgmPlayer.loadCustomAudioFile(file);
        if (statusEl) statusEl.textContent = `已帶入並播放「${res.title}」（${Math.round(res.duration)} 秒）。`;
      } catch (err) {
        if (statusEl) statusEl.textContent = `載入自訂音樂失敗：${err?.message || err}`;
      }
    };
  }

  document.addEventListener('pointerdown', (ev) => {
    if (drawer.hidden) return;
    if (drawer.contains(ev.target) || pill.contains(ev.target)) return;
    drawer.hidden = true;
    pill.setAttribute('aria-expanded', 'false');
    stopProgressPolling();
  });

  bgmPlayer.subscribe(syncUi);
  syncUi();
  return pill;
}
