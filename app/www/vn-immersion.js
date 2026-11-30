// Galgame 全介面沉浸操控模組（參考 GitHub JayziLi/AnimaVN 互動規範設計）
// 獨立運作，不修改 app.js / app.bundle.js：
// - 觀賞／隱藏 UI 模式（V 鍵、舞台空白處右鍵／雙擊、快速列「觀賞」鈕）
// - 全域沉浸模式（M 鍵／快速列「沉浸」鈕）：收起 HUD、強化音景、持久化並廣播 immersion:changed
// - 滾輪上滑開啟對話回顧 Backlog（自動避開可捲動文本框內部捲動）
// - 快捷鍵一覽浮層（? 鍵開啟，Esc 關閉）

import { claudeBus } from './event-bus.js';

const CINEMATIC_STORAGE_KEY = 'claude_novel_cinematic_mode_v1';

const INTERACTIVE_UI_SELECTOR =
  '.vn-dialogue-window, .choices, .pending-turn, #choices, .start-panel, .game-hud, .story-hud, .story-tool-status, #vnQuickBar, .game-menu, .story-exit-screen, summary, details, button, a, input, textarea, select, [role="dialog"]';

const BLOCKING_MODAL_SELECTORS = [
  '#galHeroineSelectOverlay:not([hidden])',
  '#gameMenu:not([hidden])',
  '#storyExitScreen:not([hidden])',
  '#mcStudioModal:not([hidden])',
  '#pcDeviceModal:not([hidden])',
  '#sgPhonePanel.is-open',
  '#artGalleryLightbox:not([hidden])',
  '#albumLightbox:not([hidden])',
  '.album-lightbox:not([hidden])',
  '#vnBacklogModal:not([hidden])',
  '.vn-backlog-modal:not([hidden])',
  'dialog[open]',
];

/**
 * 判斷目前鍵盤事件焦點是否在輸入表單或可編輯元件內，避免輸入文字時誤觸快速鍵。
 */
export function shouldIgnoreShortcutTarget(target) {
  if (!target) return false;
  const tag = String(target.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
    return true;
  }
  if (typeof target.closest === 'function') {
    if (target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) {
      return true;
    }
  }
  return false;
}

function defaultIsStoryActive(doc) {
  const tab = doc.getElementById('tab-story');
  if (!tab) return false;
  if (tab.hidden) return false;
  return tab.classList.contains('active') || getComputedStyle(tab).display !== 'none';
}

function hasBlockingModal(doc) {
  return BLOCKING_MODAL_SELECTORS.some((sel) => {
    const el = doc.querySelector(sel);
    return Boolean(el && !el.hidden);
  });
}

function isScrollableAncestorWithRoomUp(target, boundaryEl) {
  let node = target;
  while (node && node !== boundaryEl) {
    if (node.scrollHeight > node.clientHeight + 2 && node.scrollTop > 0) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * 建立沉浸控制器（接受測試用的 mock root / callbacks）。
 */
export function createImmersionController({
  doc = typeof document !== 'undefined' ? document : null,
  onOpenBacklog,
  isStoryActive,
} = {}) {
  let uiHidden = false;
  let cinematic = false;
  let helpOpen = false;
  let hintTimer = null;

  const getTab = () => doc?.getElementById('tab-story') || null;
  const getStage = () => getTab()?.querySelector('.vn-stage') || doc?.querySelector('.vn-stage') || null;
  const storyActive = () => (typeof isStoryActive === 'function' ? Boolean(isStoryActive()) : (doc ? defaultIsStoryActive(doc) : true));

  function ensureViewHint(stage) {
    if (!doc || !stage) return null;
    let hint = stage.querySelector('#vnViewHint');
    if (!hint) {
      hint = doc.createElement('div');
      hint.id = 'vnViewHint';
      hint.className = 'vn-view-hint';
      hint.setAttribute('role', 'status');
      hint.setAttribute('aria-live', 'polite');
      hint.textContent = '觀賞模式：點擊舞台任意處、按 V 或 Esc 顯示介面';
      hint.hidden = true;
      stage.appendChild(hint);
    }
    return hint;
  }

  function ensureShowUiPill(stage) {
    if (!doc || !stage) return null;
    let pill = stage.querySelector('#vnShowUiPill');
    if (!pill) {
      pill = doc.createElement('button');
      pill.id = 'vnShowUiPill';
      pill.type = 'button';
      pill.className = 'vn-show-ui-pill';
      pill.textContent = '👁 顯示介面 (V)';
      pill.hidden = true;
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        setUiHidden(false);
      });
      stage.appendChild(pill);
    }
    return pill;
  }

  function ensureShortcutsModal() {
    if (!doc) return null;
    let modal = doc.getElementById('vnShortcutsModal');
    if (modal) return modal;
    modal = doc.createElement('div');
    modal.id = 'vnShortcutsModal';
    modal.className = 'vn-shortcuts-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Galgame 沉浸操作快捷鍵說明');
    modal.hidden = true;
    modal.innerHTML = `
      <div class="vn-shortcuts-card">
        <div class="vn-shortcuts-head">
          <b>✦ Galgame 沉浸操控一覽</b>
          <button id="vnShortcutsCloseBtn" type="button" aria-label="關閉說明">✕</button>
        </div>
        <ul class="vn-shortcuts-list">
          <li><kbd>V</kbd> / <kbd>右鍵空白處</kbd> / <kbd>雙擊空白處</kbd><span>切換純享觀賞模式（隱藏／顯示介面）</span></li>
          <li><kbd>M</kbd><span>一鍵沉浸模式：收起全部 HUD、強化音景與光影，狀態自動保存（再按一次或點左上角標籤離開）</span></li>
          <li><kbd>滾輪上滑</kbd> / <kbd>H</kbd> / <kbd>回顧</kbd><span>開啟歷史對話回顧（LOG / Backlog）</span></li>
          <li><kbd>[</kbd> / <kbd>]</kbd> / <kbd>A−</kbd> <kbd>A+</kbd><span>即時縮小／放大故事對話與全介面字體大小（85%～200%，點百分比重設 100%）</span></li>
          <li><kbd>快存</kbd> / <kbd>快讀</kbd> / <kbd>存檔</kbd><span>故事對話窗右下 Galgame 指令列一鍵快速存檔（Q.SAVE）、快速讀檔（Q.LOAD）與存讀檔選單（SAVE）</span></li>
          <li><kbd>K</kbd><span>開啟全畫面 Galgame 七人選角大廳（隨時切換女主或加入同台）</span></li>
          <li><kbd>C</kbd> / <kbd>G</kbd><span>開啟 PC 多角色同台工作台 ／ 書庫桌面系統與西洋棋小遊戲</span></li>
          <li><kbd>T</kbd><span>開啟／關閉 AI 即時劇情時間軸與動態里程碑</span></li>
          <li><kbd>P</kbd><span>拿出／收起手機（回覆簡訊／來電／傳訊影響劇情；可於選單或設定開關）</span></li>
          <li><kbd>1</kbd>–<kbd>7</kbd><span>切換對話情緒表情與立繪神態</span></li>
          <li><kbd>F11</kbd><span>切換全視窗（只放大視窗；要連 HUD 一起收起請按 M）</span></li>
          <li><kbd>?</kbd><span>開啟或關閉本快捷鍵說明</span></li>
        </ul>
      </div>
    `;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeShortcuts();
    });
    modal.querySelector('#vnShortcutsCloseBtn')?.addEventListener('click', () => closeShortcuts());
    (doc.body || doc.documentElement)?.appendChild(modal);
    return modal;
  }

  function ensureCinematicPill(stage) {
    if (!doc || !stage) return null;
    let pill = stage.querySelector('#vnCinematicPill');
    if (!pill) {
      pill = doc.createElement('button');
      pill.id = 'vnCinematicPill';
      pill.type = 'button';
      pill.className = 'vn-cinematic-pill';
      pill.textContent = '🎬 沉浸中 · 按 M 退出';
      pill.addEventListener('click', (e) => { e.stopPropagation(); setCinematicMode(false, 'pill'); });
      stage.appendChild(pill);
    }
    return pill;
  }

  function emitImmersion(source) {
    const detail = { enabled: cinematic, uiHidden, source };
    try { claudeBus.emit('immersion:changed', detail); } catch (_) {}
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('immersion:changed', { detail }));
      }
    } catch (_) {}
  }

  function applyCinematicState() {
    const body = doc?.body || doc?.documentElement;
    if (body) body.classList.toggle('cinematic-mode', cinematic);
    const tab = getTab();
    if (tab) tab.classList.toggle('cinematic-mode', cinematic);
    const btn = doc?.getElementById('vnQuickCinematic');
    if (btn) btn.setAttribute('aria-pressed', cinematic ? 'true' : 'false');
    const pill = ensureCinematicPill(getStage());
    if (pill) pill.hidden = !cinematic;
  }

  function loadCinematicPreference() {
    try {
      if (typeof localStorage !== 'undefined') cinematic = localStorage.getItem(CINEMATIC_STORAGE_KEY) === '1';
    } catch (_) { cinematic = false; }
  }

  function setCinematicMode(next, source = 'api') {
    cinematic = Boolean(next);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(CINEMATIC_STORAGE_KEY, cinematic ? '1' : '0');
    } catch (_) {}
    return setUiHidden(cinematic, source, true);
  }

  function toggleCinematicMode(source = 'shortcut') {
    return setCinematicMode(!cinematic, source);
  }

  function setUiHidden(next, source = 'ui', fromCinematic = false) {
    uiHidden = Boolean(next);
    if (!fromCinematic && !uiHidden && cinematic) {
      cinematic = false;
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(CINEMATIC_STORAGE_KEY, '0'); } catch (_) {}
    }
    const tab = getTab();
    const stage = getStage();
    if (tab) tab.classList.toggle('vn-ui-hidden', uiHidden);
    const btn = doc?.getElementById('vnQuickHideUi');
    if (btn) btn.setAttribute('aria-pressed', uiHidden ? 'true' : 'false');
    const pill = ensureShowUiPill(stage);
    if (pill) pill.hidden = !uiHidden;

    const hint = ensureViewHint(stage);
    if (hint && !hint.hidden) {
      hint.textContent = cinematic ? '沉浸模式：按 M、V 或 Esc 離開' : '觀賞模式：點擊舞台任意處、按 V 或 Esc 顯示介面';
    }
    applyCinematicState();
    emitImmersion(source);
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = null;
    }
    if (hint) {
      if (uiHidden) {
        hint.hidden = false;
        hintTimer = setTimeout(() => {
          hint.hidden = true;
        }, 2200);
      } else {
        hint.hidden = true;
      }
    }
    return uiHidden;
  }

  function toggleUiHidden() {
    return setUiHidden(!uiHidden);
  }

  function openShortcuts() {
    helpOpen = true;
    const modal = ensureShortcutsModal();
    if (modal) modal.hidden = false;
    return helpOpen;
  }

  function closeShortcuts() {
    helpOpen = false;
    const modal = doc?.getElementById('vnShortcutsModal');
    if (modal) modal.hidden = true;
    return helpOpen;
  }

  function toggleShortcuts() {
    return helpOpen ? closeShortcuts() : openShortcuts();
  }

  function triggerBacklog() {
    const fn = onOpenBacklog || (typeof window !== 'undefined' ? window.__openBacklog : null);
    if (typeof fn === 'function') {
      fn();
      return true;
    }
    const logBtn = doc?.getElementById('storyLogBtn');
    if (logBtn) {
      logBtn.click();
      return true;
    }
    return false;
  }

  function showQuickToast(message) {
    if (!doc || !message) return;
    const notice = doc.getElementById('storyNotice');
    if (notice) {
      notice.textContent = message;
      notice.hidden = false;
      setTimeout(() => {
        if (notice.textContent === message) notice.hidden = true;
      }, 2200);
    }
  }

  function triggerQuickSave() {
    const btn = doc?.getElementById('quickSaveBtn');
    if (btn) {
      btn.click();
      showQuickToast('✦ Q.SAVE · 已快速保存目前進度');
      return true;
    }
    return false;
  }

  function triggerQuickLoad() {
    const btn = doc?.getElementById('quickLoadBtn');
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }

  function triggerOpenSaveSlots() {
    const hudSave = doc?.getElementById('storySaveHudBtn');
    if (hudSave && !hudSave.hidden) {
      hudSave.click();
      return true;
    }
    const menuBtn = doc?.getElementById('gameMenuBtn');
    const slotsBtn = doc?.getElementById('gmMenuSlotsBtn');
    if (menuBtn && slotsBtn) {
      const menu = doc?.getElementById('gameMenu');
      if (menu && menu.hidden) menuBtn.click();
      slotsBtn.click();
      return true;
    }
    return false;
  }

  function readStoryFontScaleLabel() {
    const raw = doc?.getElementById('storyTextSizeLabel')?.textContent?.trim();
    if (raw) return raw;
    const cssVal = parseFloat(doc?.documentElement?.style?.getPropertyValue('--story-font-scale') || '1');
    const pct = Math.round((Number.isFinite(cssVal) && cssVal > 0 ? cssVal : 1) * 100);
    return `${pct}%`;
  }

  function syncFontControlsUi() {
    if (!doc) return;
    const labelText = readStoryFontScaleLabel();
    const shrinkDisabled = doc.getElementById('storyTextShrinkBtn')?.getAttribute('aria-disabled') === 'true';
    const growDisabled = doc.getElementById('storyTextGrowBtn')?.getAttribute('aria-disabled') === 'true';
    doc.querySelectorAll('[data-gal-font-label]').forEach((el) => {
      if (el.textContent !== labelText) el.textContent = labelText;
    });
    doc.querySelectorAll('[data-gal-font-step="-1"]').forEach((btn) => {
      btn.setAttribute('aria-disabled', shrinkDisabled ? 'true' : 'false');
    });
    doc.querySelectorAll('[data-gal-font-step="1"]').forEach((btn) => {
      btn.setAttribute('aria-disabled', growDisabled ? 'true' : 'false');
    });
  }

  function stepFontScale(direction) {
    if (!doc) return false;
    const targetId = direction < 0 ? 'storyTextShrinkBtn' : 'storyTextGrowBtn';
    const nativeBtn = doc.getElementById(targetId);
    if (nativeBtn) {
      nativeBtn.click();
      syncFontControlsUi();
      showQuickToast(`✦ 字體大小：${readStoryFontScaleLabel()}`);
      return true;
    }
    const scales = [0.85, 0.925, 1, 1.15, 1.35, 1.6, 2];
    const cur = parseFloat(doc.documentElement.style.getPropertyValue('--story-font-scale') || '1') || 1;
    let idx = scales.findIndex((s) => Math.abs(s - cur) < 0.02);
    if (idx < 0) idx = 2;
    const nextIdx = Math.max(0, Math.min(scales.length - 1, idx + (direction < 0 ? -1 : 1)));
    doc.documentElement.style.setProperty('--story-font-scale', String(scales[nextIdx]));
    syncFontControlsUi();
    showQuickToast(`✦ 字體大小：${Math.round(scales[nextIdx] * 100)}%`);
    return true;
  }

  function resetFontScale() {
    if (!doc) return false;
    const nativeLabel = doc.getElementById('storyTextSizeLabel');
    if (nativeLabel) {
      nativeLabel.click();
    } else {
      doc.documentElement.style.setProperty('--story-font-scale', '1');
    }
    syncFontControlsUi();
    showQuickToast('✦ 字體大小已重設為 100%');
    return true;
  }

  function bindFontControlGroup(root) {
    if (!root) return;
    root.querySelectorAll('[data-gal-font-step]').forEach((btn) => {
      if (btn.dataset.galFontBound === '1') return;
      btn.dataset.galFontBound = '1';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        stepFontScale(Number(btn.dataset.galFontStep) < 0 ? -1 : 1);
      });
    });
    root.querySelectorAll('[data-gal-font-reset]').forEach((btn) => {
      if (btn.dataset.galFontBound === '1') return;
      btn.dataset.galFontBound = '1';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetFontScale();
      });
    });
  }

  function mountFontControls() {
    if (!doc) return;
    // 1) 故事進行中底部 Galgame 系統指令列 (#vnQuickBar) 加入緊湊字級調節組 A− / 100% / A+
    const quickBar = doc.getElementById('vnQuickBar');
    if (quickBar && !quickBar.querySelector('#vnQuickFontGroup')) {
      const grp = doc.createElement('span');
      grp.id = 'vnQuickFontGroup';
      grp.className = 'vn-quick-font-group';
      grp.setAttribute('role', 'group');
      grp.setAttribute('aria-label', '故事字體大小調節');
      grp.innerHTML =
        '<button type="button" id="vnQuickFontShrink" class="vn-quick-btn vn-quick-font-btn" data-gal-font-step="-1" title="縮小故事字體（[）" aria-label="縮小故事字體">A−</button>' +
        '<button type="button" id="vnQuickFontLabel" class="vn-quick-btn vn-quick-font-val" data-gal-font-reset="1" data-gal-font-label="1" title="點擊重設為 100% 字體大小" aria-label="目前字體大小，點擊重設為 100%">100%</button>' +
        '<button type="button" id="vnQuickFontGrow" class="vn-quick-btn vn-quick-font-btn" data-gal-font-step="1" title="放大故事字體（]）" aria-label="放大故事字體">A+</button>';
      bindFontControlGroup(grp);
      const anchor = quickBar.querySelector('#vnQuickQSave') || quickBar.querySelector('#vnQuickHideUi');
      if (anchor && anchor.parentNode === quickBar) quickBar.insertBefore(grp, anchor);
      else quickBar.appendChild(grp);
    }

    // 2) 開局「開始新故事」面板內加入字體大小調節列
    const startScroll = doc.querySelector('#tab-story .start-panel .start-panel-scroll');
    if (startScroll && !doc.getElementById('openingFontSizeControl')) {
      const row = doc.createElement('div');
      row.id = 'openingFontSizeControl';
      row.className = 'opening-font-size-row';
      row.innerHTML =
        '<span class="opening-style-label">🔤 字體大小</span>' +
        '<div class="gal-font-ctrl-pill" role="group" aria-label="開局介面字體大小調節">' +
          '<button type="button" data-gal-font-step="-1" title="縮小字體">A−</button>' +
          '<button type="button" data-gal-font-reset="1" data-gal-font-label="1" title="重設為 100%">100%</button>' +
          '<button type="button" data-gal-font-step="1" title="放大字體">A+</button>' +
        '</div>';
      bindFontControlGroup(row);
      const aiRow = startScroll.querySelector('.start-ai-row');
      if (aiRow) aiRow.insertAdjacentElement('beforebegin', row);
      else startScroll.appendChild(row);
    }

    // 3) 系統設定頁 (#tab-settings) 頂部「遊戲設定」區加入清楚的字體大小卡片
    const settingsBox = doc.querySelector('#tab-settings .settings');
    if (settingsBox && !doc.getElementById('settingsFontSizeCard')) {
      const card = doc.createElement('div');
      card.id = 'settingsFontSizeCard';
      card.className = 'gift-difficulty-setting gal-font-setting-card';
      card.innerHTML =
        '<label>故事與介面字體大小（85% ～ 200%）</label>' +
        '<div class="gal-font-setting-controls" role="group" aria-label="字體大小七段調節">' +
          '<button type="button" id="settingsFontShrinkBtn" data-gal-font-step="-1">A− 縮小字體</button>' +
          '<button type="button" id="settingsFontResetBtn" data-gal-font-reset="1" data-gal-font-label="1" title="點一下重設為 100%">100%</button>' +
          '<button type="button" id="settingsFontGrowBtn" data-gal-font-step="1">A+ 放大字體</button>' +
        '</div>' +
        '<p class="note">即時縮放對話框內文、角色名牌、分支選項與系統介面字體（支援七段 85%～200% 與快捷鍵 [ / ]），自動保存於本機。</p>';
      bindFontControlGroup(card);
      const firstSetting = settingsBox.querySelector('.gift-difficulty-setting');
      if (firstSetting) firstSetting.insertAdjacentElement('afterend', card);
      else settingsBox.appendChild(card);
    }

    syncFontControlsUi();
  }

  function mountQuickButton() {
    if (!doc) return false;
    const quickBar = doc.getElementById('vnQuickBar');
    if (quickBar) {
      const hideAnchor = quickBar.querySelector('#vnQuickHideUi');
      const insertQuickBtn = (id, label, title, className, onClick) => {
        if (quickBar.querySelector(`#${id}`)) return;
        const b = doc.createElement('button');
        b.id = id;
        b.type = 'button';
        b.className = `vn-quick-btn ${className || ''}`.trim();
        b.textContent = label;
        b.title = title;
        b.setAttribute('aria-label', title);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          onClick(e);
        });
        if (hideAnchor && hideAnchor.parentNode === quickBar) {
          quickBar.insertBefore(b, hideAnchor);
        } else {
          quickBar.appendChild(b);
        }
      };

      insertQuickBtn('vnQuickQSave', '快存', 'Galgame 快速存檔 Q.SAVE（Ctrl+S）', 'vn-quick-gal-sys', () => triggerQuickSave());
      insertQuickBtn('vnQuickQLoad', '快讀', 'Galgame 快速讀檔 Q.LOAD', 'vn-quick-gal-sys', () => triggerQuickLoad());
      insertQuickBtn('vnQuickSaveMenu', '存檔', '開啟存檔／讀檔管理 SAVE / LOAD', 'vn-quick-gal-sys', () => triggerOpenSaveSlots());
      insertQuickBtn('vnQuickLogBtn', '回顧', '開啟歷史對話回顧 LOG / BACKLOG（H／滾輪上滑）', 'vn-quick-gal-sys', () => triggerBacklog());
      insertQuickBtn('vnQuickConfigBtn', '設定', '開啟系統設定與典藏畫廊 CONFIG', 'vn-quick-gal-sys', () => switchAppTab('settings'));

      if (!quickBar.querySelector('#vnQuickHideUi')) {
        const btn = doc.createElement('button');
        btn.id = 'vnQuickHideUi';
        btn.type = 'button';
        btn.className = 'vn-quick-btn vn-quick-hide-btn';
        btn.textContent = '觀賞';
        btn.title = '隱藏介面純享立繪與舞台（V／右鍵空白處／雙擊空白處）';
        btn.setAttribute('aria-pressed', uiHidden ? 'true' : 'false');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleUiHidden();
        });
        quickBar.appendChild(btn);
      }
      if (!quickBar.querySelector('#vnQuickCinematic')) {
        const cineBtn = doc.createElement('button');
        cineBtn.id = 'vnQuickCinematic';
        cineBtn.type = 'button';
        cineBtn.className = 'vn-quick-btn vn-quick-cinematic-btn';
        cineBtn.textContent = '沉浸';
        cineBtn.title = '一鍵沉浸模式（M）：收起 HUD、強化音景與光影';
        cineBtn.setAttribute('aria-pressed', cinematic ? 'true' : 'false');
        cineBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleCinematicMode('quickbar'); });
        quickBar.appendChild(cineBtn);
      }
      if (!quickBar.querySelector('#vnQuickHelpBtn')) {
        const helpBtn = doc.createElement('button');
        helpBtn.id = 'vnQuickHelpBtn';
        helpBtn.type = 'button';
        helpBtn.className = 'vn-quick-btn vn-quick-help-btn';
        helpBtn.textContent = '?';
        helpBtn.title = 'Galgame 快捷鍵說明（?）';
        helpBtn.setAttribute('aria-label', '快捷鍵說明');
        helpBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleShortcuts();
        });
        quickBar.appendChild(helpBtn);
      }
    }
    mountSubpageGalNavDock();
    mountFontControls();
    return Boolean(quickBar);
  }

  function switchAppTab(tabKey) {
    if (!doc) return;
    if (tabKey === 'gallery') {
      if (typeof window !== 'undefined' && typeof window.__artGallery?.openGalleryTab === 'function') {
        window.__artGallery.openGalleryTab();
        return;
      }
      tabKey = 'settings';
    }
    const btn =
      doc.querySelector(`.tab-btn[data-tab="${tabKey}"]`) ||
      doc.querySelector(`[data-tab="${tabKey}"]`);
    if (btn) btn.click();
  }

  function mountSubpageGalNavDock() {
    if (!doc) return;
    if (doc.body && !doc.body.classList.contains('is-full-galgame-ui')) {
      doc.body.classList.add('is-full-galgame-ui');
    }
    const subTabs = [
      { id: 'tab-profile', key: 'profile', label: 'CHARACTER · 角色與立繪殿堂' },
      { id: 'tab-workshop', key: 'workshop', label: 'WORKSHOP · 劇本與創意工坊' },
      { id: 'tab-settings', key: 'settings', label: 'SYSTEM · 系統設定與典藏畫廊' },
    ];
    for (const info of subTabs) {
      const panel = doc.getElementById(info.id);
      if (!panel || panel.querySelector('.gal-subpage-hud')) continue;
      const hud = doc.createElement('nav');
      hud.className = 'gal-subpage-hud';
      hud.setAttribute('aria-label', 'Galgame 全局系統導航列');
      hud.innerHTML = `
        <div class="gal-subpage-hud-left">
          <button type="button" class="gal-hud-nav-btn is-back" data-gal-nav="story">◁ STORY 故事舞台</button>
          <span class="gal-subpage-kicker">✦ ${info.label}</span>
        </div>
        <div class="gal-subpage-hud-right">
          <span class="gal-font-ctrl-pill is-hud" role="group" aria-label="字體大小調節">
            <button type="button" data-gal-font-step="-1" title="縮小字體（[）">A−</button>
            <button type="button" data-gal-font-reset="1" data-gal-font-label="1" title="點擊重設為 100%">100%</button>
            <button type="button" data-gal-font-step="1" title="放大字體（]）">A+</button>
          </span>
          <button type="button" class="gal-hud-nav-btn is-gold" data-gal-act="heroine-select">👑 全畫面選角大廳 (K)</button>
          <button type="button" class="gal-hud-nav-btn${info.key === 'profile' ? ' is-active' : ''}" data-gal-nav="profile">👤 角色檔案</button>
          <button type="button" class="gal-hud-nav-btn" data-gal-nav="gallery">🖼 典藏畫廊</button>
          <button type="button" class="gal-hud-nav-btn${info.key === 'workshop' ? ' is-active' : ''}" data-gal-nav="workshop">🧪 創意工坊</button>
          <button type="button" class="gal-hud-nav-btn${info.key === 'settings' ? ' is-active' : ''}" data-gal-nav="settings">⚙ 系統設定</button>
        </div>
      `;
      hud.querySelectorAll('[data-gal-nav]').forEach((b) => {
        b.addEventListener('click', () => switchAppTab(b.dataset.galNav));
      });
      hud.querySelector('[data-gal-act="heroine-select"]')?.addEventListener('click', () => {
        if (typeof window !== 'undefined') window.__multiCharStudio?.openHeroineSelect?.();
      });
      bindFontControlGroup(hud);
      panel.insertBefore(hud, panel.firstChild);
    }
  }

  function bindStageAndKeys() {
    if (!doc || typeof window === 'undefined') return;
    const stage = getStage();
    if (stage && stage.dataset.immersionBound !== '1') {
      stage.dataset.immersionBound = '1';

      // 觀賞模式下左鍵點擊舞台任意位置即還原 UI，且攔截以免誤觸按鈕
      stage.addEventListener(
        'click',
        (e) => {
          if (!uiHidden) return;
          e.preventDefault();
          e.stopPropagation();
          setUiHidden(false);
        },
        true,
      );

      // 舞台空白處右鍵切換觀賞模式
      stage.addEventListener('contextmenu', (e) => {
        if (!storyActive() || hasBlockingModal(doc)) return;
        const target = e.target;
        if (!uiHidden && target?.closest?.(INTERACTIVE_UI_SELECTOR)) return;
        e.preventDefault();
        toggleUiHidden();
      });

      // 舞台空白處雙擊切換觀賞模式
      stage.addEventListener('dblclick', (e) => {
        if (!storyActive() || hasBlockingModal(doc)) return;
        const target = e.target;
        if (!uiHidden && target?.closest?.(INTERACTIVE_UI_SELECTOR)) return;
        e.preventDefault();
        toggleUiHidden();
      });

      // 滾輪上滑開啟歷史回顧 Backlog（不搶走可捲動對話、待辦自動化面板與選項匣的向上捲動）
      stage.addEventListener(
        'wheel',
        (e) => {
          if (!storyActive() || uiHidden || helpOpen || hasBlockingModal(doc)) return;
          if (getTab()?.classList.contains('has-web-pending')) return;
          if (e.target?.closest?.('.pending-turn, .start-panel, .gal-select-overlay')) return;
          if (e.deltaY >= -36) return;
          if (isScrollableAncestorWithRoomUp(e.target, stage)) return;
          triggerBacklog();
        },
        { passive: true },
      );
    }

    if (doc.documentElement.dataset.vnImmersionKeysBound !== '1') {
      doc.documentElement.dataset.vnImmersionKeysBound = '1';
      window.addEventListener(
        'keydown',
        (e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;

          if (helpOpen && (e.key === 'Escape' || e.key === '?' || e.key === '/')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeShortcuts();
            return;
          }

          if (uiHidden && (e.key === 'Escape' || e.key === 'v' || e.key === 'V' || e.key === ' ' || e.key === 'm' || e.key === 'M')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            setUiHidden(false);
            return;
          }

          if (!storyActive() || hasBlockingModal(doc) || shouldIgnoreShortcutTarget(e.target)) return;

          if (e.key === 'v' || e.key === 'V') {
            e.preventDefault();
            toggleUiHidden();
          } else if (e.key === 'm' || e.key === 'M') {
            e.preventDefault();
            toggleCinematicMode('key');
          } else if (e.key === '[') {
            e.preventDefault();
            stepFontScale(-1);
          } else if (e.key === ']') {
            e.preventDefault();
            stepFontScale(1);
          } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
            e.preventDefault();
            toggleShortcuts();
          }
        },
        true,
      );
    }
  }

  function init() {
    if (!doc) return;
    loadCinematicPreference();
    bindStageAndKeys();
    mountQuickButton();
    if (cinematic) setUiHidden(true, 'restore', true);
    if (typeof MutationObserver === 'function') {
      const obs = new MutationObserver(() => {
        bindStageAndKeys();
        mountQuickButton();
      });
      obs.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
    }
  }

  return {
    isUiHidden: () => uiHidden,
    isCinematicMode: () => cinematic,
    isHelpOpen: () => helpOpen,
    setUiHidden,
    toggleUiHidden,
    setCinematicMode,
    toggleCinematicMode,
    openShortcuts,
    closeShortcuts,
    toggleShortcuts,
    stepFontScale,
    resetFontScale,
    mountQuickButton,
    init,
  };
}

let controller = null;
if (typeof document !== 'undefined') {
  controller = createImmersionController({ doc: document });
  const start = () => controller.init();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
  if (typeof window !== 'undefined') {
    window.__vnImmersion = controller;
  }
}
