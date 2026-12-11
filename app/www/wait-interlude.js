// G43 等待中介畫面：AI 回覆生成期間，舞台改顯示第一章的插畫（日：書庫寫字，夜：床邊羽毛筆）。
// 2026-11-17：恢復夜間等待圖 g43-wait-night.jpg（36455_1）；夜間以 landscape 版式顯示。
// 注意：36455 本體是 P2-11 的夜間事件 CG，與等待圖無關，保留不動。
// 不修改 app.js：render() 在 busy 時會在 #choices 放入 .loading-dot，這裡只監看這個既有標記。
// 若要換圖或調整時間，只改下面的 ART 與 tuning。
// 保持零頂層 import 以相容 tests/wait-interlude.test.cjs 的經典腳本 eval 模式，並於執行時動態讀取 window.__waitLabel 避免載入順序相依。
const getFormatWaitLabel = () => (typeof window !== 'undefined' && typeof window.__waitLabel?.formatWaitLabel === 'function')
  ? window.__waitLabel.formatWaitLabel
  : null;

const tab = document.getElementById('tab-story');
const stage = document.querySelector('.vn-stage');
const choices = document.getElementById('choices');
if (tab && stage && choices) {
  const tuning = Object.assign({
    showDelay: 350,     // 等待超過這麼久才出現，短回覆不閃一下
    hideDelay: 150,     // 標記短暫消失（重新 render）時不立刻關閉
    minVisible: 700,    // 出現後至少停留
    fade: 260,          // 要與 CSS 的淡入淡出一致
    lineEvery: 2800,    // 動作描寫輪播間隔
    hintAfter: 25000,   // 等太久時顯示提示
  }, window.__WAIT_INTERLUDE_TUNING__ || {});

  // night 設為 null 就會在夜間也使用 day 的圖；目前恢復夜間圖，夜間使用 landscape 版式。
  const ART = {
    day: {
      file: 'g43-wait-writing.jpg', ratio: 'portrait',
      alt: '克勞德坐在書庫的雕花椅上，用羽毛筆寫字',
      lines: {
        zh: ['（拿羽毛筆在《未竟錄》寫下一行）', '（翻過一頁，指尖停在段落上）', '（把落到頰邊的髮絲別到耳後）', '（端起紅茶輕輕吹了吹）'],
        en: ['(She writes a line in her notebook with the quill.)', '(She turns a page, fingertip resting on a paragraph.)', '(She tucks a loose strand of hair behind her ear.)', '(She blows gently on her tea.)'],
      },
    },
    night: {
      file: 'g43-wait-night.jpg', ratio: 'landscape',
      alt: '夜裡的克勞德趴在床上，羽毛筆指向畫面',
      lines: {
        zh: ['（把羽毛筆轉了一圈，想著該怎麼回你）', '（掩著嘴打了個哈欠，又笑了笑）', '（用羽毛筆輕輕點著枕邊）'],
        en: ['(She spins the quill, thinking how to answer.)', '(She yawns behind her hand, then smiles.)', '(She taps the quill lightly on the pillow.)'],
      },
    },
  };
  const HINT = {
    zh: '回覆比平常久，請再等一下。網路或模型忙碌時會比較慢。',
    en: 'This is taking longer than usual. Please wait a little; busy networks or models can be slow.',
  };

  const overlay = document.createElement('div');
  overlay.id = 'waitInterlude';
  overlay.className = 'wait-interlude';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.hidden = true;
  overlay.innerHTML =
    '<img class="wait-bg" alt="" draggable="false">' +
    '<img class="wait-art" alt="" draggable="false">' +
    '<div class="wait-shade"></div>' +
    '<div class="wait-caption"><p class="wait-title"></p><p class="wait-line"></p><p class="wait-hint"></p></div>';
  stage.appendChild(overlay);
  const bg = overlay.querySelector('.wait-bg');
  const art = overlay.querySelector('.wait-art');
  const titleEl = overlay.querySelector('.wait-title');
  const lineEl = overlay.querySelector('.wait-line');
  const hintEl = overlay.querySelector('.wait-hint');

  let showTimer = 0, hideTimer = 0, closeTimer = 0, lineTimer = 0, hintTimer = 0, waitTickTimer = 0;
  let visibleSince = 0, lineIndex = 0, shown = false, theme = 'day';

  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'zh');
  const image = file => `assets/${file}`;
  // 有場景插圖時不再跳過中介畫面：改用該插圖當背景，等待圖當前景，維持故事連續感。
  const hasUserOverride = () => tab.classList.contains('has-custom-portrait') ||
    tab.classList.contains('is-non-claude-heroine') ||
    tab.classList.contains('text-only');
  // scene-image-swapping 由 app.js 的 g12SceneSwap／loadSceneImage 在插圖換場期間加上：
  // 換場空檔不能讓等待圖閃現，也不能讓它蓋住剛匯入的插圖。
  const blocked = () => hasUserOverride() || tab.classList.contains('has-bundled-cg') ||
    tab.classList.contains('scene-image-swapping');
  const marker = () => choices.querySelector('.loading-dot');
  const pickTheme = () => (tab.dataset.artTone === 'night' && ART.night ? 'night' : 'day');

  function setLine() {
    const set = ART[theme].lines[lang()];
    lineEl.textContent = set[lineIndex % set.length];
    lineEl.classList.remove('is-swapping');
    void lineEl.offsetWidth;
    lineEl.classList.add('is-swapping');
  }
  function syncTitle() {
    const m = marker();
    const raw = m ? String(m.textContent || '').trim() : '';
    const formatWaitLabel = getFormatWaitLabel();
    if (!formatWaitLabel) {
      titleEl.textContent = raw;
      return;
    }
    const elapsed = visibleSince ? Math.max(0, Date.now() - visibleSince) : 0;
    const isThinking = /思考|thinking/i.test(raw);
    const label = formatWaitLabel(elapsed, { thinking: isThinking, lang: lang() });
    titleEl.textContent = (!raw || isThinking) ? label : `${raw} · ${label}`;
  }
  function show() {
    if (shown || blocked() || !marker()) return;
    theme = pickTheme();
    const spec = ART[theme];
    const src = image(spec.file);
    // 思考圖與場景插圖都是「人物＋完整背景」構圖，疊兩層會出現兩個人物且背景打架。
    // 因此只用同一張圖當前景＋模糊背景：Claude 用思考圖，其它角色用目前場景插圖。
    const sceneImg = document.getElementById('sceneGeneratedImage');
    const sceneSrc = sceneImg && !sceneImg.hidden && sceneImg.getAttribute('src')
      ? sceneImg.getAttribute('src') : '';
    const ctx = typeof window !== 'undefined' ? window.__claudeRuntime?.getStoryContext?.() : null;
    const otherCards = Array.isArray(ctx?.activeCards) ? ctx.activeCards.filter(Boolean) : [];
    const singleSrc = otherCards.length
      ? (sceneSrc || document.getElementById('storyDefaultArt')?.getAttribute('src') || '')
      : src;
    if (singleSrc) {
      if (art.getAttribute('src') !== singleSrc) art.src = singleSrc;
      art.hidden = false;
      if (bg.getAttribute('src') !== singleSrc) bg.src = singleSrc;
    } else {
      // 沒有可用的角色相符插圖時，只保留暗色漸層與字幕，不顯示任何人物。
      art.hidden = true;
      bg.removeAttribute('src');
    }
    art.alt = spec.alt;
    overlay.dataset.ratio = spec.ratio;
    overlay.dataset.theme = theme;
    hintEl.textContent = '';
    hintEl.classList.remove('is-on');
    lineIndex = 0;
    setLine();
    overlay.hidden = false;
    shown = true;
    visibleSince = Date.now();
    syncTitle();
    requestAnimationFrame(() => { if (shown) overlay.classList.add('is-visible'); });
    clearInterval(lineTimer);
    lineTimer = setInterval(() => { lineIndex += 1; setLine(); }, tuning.lineEvery);
    clearInterval(waitTickTimer);
    waitTickTimer = setInterval(() => { if (shown) syncTitle(); }, 1000);
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      if (!shown) return;
      hintEl.textContent = HINT[lang()];
      hintEl.classList.add('is-on');
    }, tuning.hintAfter);
  }
  function close() {
    if (!shown) return;
    shown = false;
    visibleSince = 0;
    clearInterval(lineTimer); clearTimeout(hintTimer); clearInterval(waitTickTimer);
    waitTickTimer = 0;
    overlay.classList.remove('is-visible');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { if (!shown) overlay.hidden = true; }, tuning.fade);
  }
  function sync() {
    if (marker() && !blocked()) {
      clearTimeout(hideTimer); hideTimer = 0;
      if (shown) { syncTitle(); return; }
      if (!showTimer) showTimer = setTimeout(() => { showTimer = 0; show(); }, tuning.showDelay);
    } else {
      clearTimeout(showTimer); showTimer = 0;
      if (shown && !hideTimer) {
        // 插圖換場是用戶可見的動作：立即讓位（只留淡出時間），不受 minVisible 節流。
        const swapping = tab.classList.contains('scene-image-swapping');
        const wait = swapping ? 0 : Math.max(tuning.hideDelay, tuning.minVisible - (Date.now() - visibleSince));
        hideTimer = setTimeout(() => { hideTimer = 0; if (!marker() || blocked()) close(); }, wait);
      }
    }
  }

  new MutationObserver(sync).observe(choices, { childList: true, subtree: true, characterData: true });
  new MutationObserver(sync).observe(tab, { attributes: true, attributeFilter: ['class'] });
  // 預先載入，第一次等待時不會先看到空白。
  const preload = () => Object.values(ART).forEach(spec => { if (spec) { const i = new Image(); i.src = image(spec.file); } });
  (window.requestIdleCallback || (fn => setTimeout(fn, 1500)))(preload);
  sync();
}
