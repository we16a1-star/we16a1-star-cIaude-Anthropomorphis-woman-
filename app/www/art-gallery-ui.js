// 典藏美術與立繪素材庫（36676–37122）前端獨立模組
// 不修改 app.js / app.bundle.js / character-portrait.js；以獨立 localStorage 鍵持久化已套用素材，
// 並在 DOM 層完整保留透明去背 PNG 通道與 .has-custom-portrait.is-transparent-portrait 狀態。

const GALLERY_PORTRAIT_KEY = 'claude_novel_gallery_portrait_v1';
const GALLERY_BG_KEY = 'claude_novel_gallery_bg_v1';
const CONFIG_URL = 'config/art_gallery.json';
const DEFAULT_PORTRAIT_SRC = 'assets/portrait.webp';

const CATEGORY_LABELS = [
  { key: 'all', label: '全部素材' },
  { key: 'portraits', label: 'Claude娘立繪' },
  { key: 'cgs', label: '劇情與換裝 CG' },
  { key: 'refs', label: '三視圖設定稿' },
  { key: 'guests', label: '客串 AI 娘' },
];

function currentActiveHeroineName() {
  return document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
}

function isClaudeHeroineActive() {
  const name = currentActiveHeroineName();
  return name === 'Claude娘' || name === '克勞德';
}

function isGuestHeroineActive(item) {
  if (!item || item.category !== 'guests') return false;
  const active = currentActiveHeroineName();
  return Boolean(item.heroineName ? item.heroineName === active : String(item.title || '').includes(active));
}

function applyGuestHeroine(item) {
  if (!item?.heroineId) return false;
  writeSavedPortrait(null);
  const studio = typeof window !== 'undefined' ? window.__multiCharStudio : null;
  if (typeof studio?.switchMainHeroine === 'function') {
    Promise.resolve(studio.switchMainHeroine(item.heroineId))
      .then(() => {
        renderGallerySection();
        refreshLightboxUi();
      })
      .catch(() => {});
  }
  renderGallerySection();
  refreshLightboxUi();
  return true;
}

let entries = [];
let activeCategory = 'all';
let lightboxIndex = -1;
let applyingDom = false;
let applyingBgDom = false;

function readSavedPortrait() {
  try {
    const raw = localStorage.getItem(GALLERY_PORTRAIT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.file !== 'string' || !parsed.file) return null;
    return {
      id: String(parsed.id || ''),
      file: parsed.file,
      title: String(parsed.title || 'Claude 娘'),
      transparent: Boolean(parsed.transparent),
    };
  } catch (_) {
    return null;
  }
}

function writeSavedPortrait(item) {
  try {
    if (!item) {
      localStorage.removeItem(GALLERY_PORTRAIT_KEY);
      return;
    }
    localStorage.setItem(GALLERY_PORTRAIT_KEY, JSON.stringify({
      id: item.id,
      file: item.file,
      title: item.title,
      transparent: Boolean(item.transparent),
    }));
  } catch (_) {}
}

function readSavedBg() {
  try {
    const raw = localStorage.getItem(GALLERY_BG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.file !== 'string' || !parsed.file) return null;
    return {
      id: String(parsed.id || ''),
      file: parsed.file,
      title: String(parsed.title || '背景 CG'),
    };
  } catch (_) {
    return null;
  }
}

function writeSavedBg(item) {
  try {
    if (!item) {
      localStorage.removeItem(GALLERY_BG_KEY);
      return;
    }
    localStorage.setItem(GALLERY_BG_KEY, JSON.stringify({
      id: item.id,
      file: item.file,
      title: item.title,
    }));
  } catch (_) {}
}

function syncBgDom() {
  if (applyingBgDom) return;
  applyingBgDom = true;
  try {
    const savedBg = readSavedBg();
    const tab = document.getElementById('tab-story');
    const stage = tab?.querySelector('.vn-stage') || document.querySelector('#tab-story .vn-stage');
    if (tab && stage) {
      if (savedBg) {
        if (!tab.classList.contains('has-gallery-bg')) tab.classList.add('has-gallery-bg');
        const nextUrl = `url("assets/${savedBg.file}")`;
        if (stage.style.getPropertyValue('--gallery-bg-url') !== nextUrl) {
          stage.style.setProperty('--gallery-bg-url', nextUrl);
        }
      } else {
        if (tab.classList.contains('has-gallery-bg')) tab.classList.remove('has-gallery-bg');
        if (stage.style.getPropertyValue('--gallery-bg-url')) {
          stage.style.removeProperty('--gallery-bg-url');
        }
      }
    }
  } finally {
    applyingBgDom = false;
  }
}

function syncPortraitDom() {
  const saved = readSavedPortrait();
  if (!saved || applyingDom) return;
  applyingDom = true;
  try {
    const src = 'assets/' + saved.file;
    const tab = document.getElementById('tab-story');
    const storyImg = document.getElementById('storyPortrait');
    const profileImg = document.getElementById('profilePortrait');
    const badge = document.getElementById('customPortraitBadge');

    if (storyImg && storyImg.getAttribute('src') !== src) {
      storyImg.src = src;
      storyImg.alt = saved.title || 'Claude 娘';
    }
    if (profileImg && profileImg.getAttribute('src') !== src) {
      profileImg.src = src;
      profileImg.alt = saved.title || 'Claude 娘';
    }
    if (tab) {
      if (!tab.classList.contains('has-custom-portrait')) tab.classList.add('has-custom-portrait');
      const wantTransparent = Boolean(saved.transparent);
      if (tab.classList.contains('is-transparent-portrait') !== wantTransparent) {
        tab.classList.toggle('is-transparent-portrait', wantTransparent);
      }
    }
    if (badge && badge.hidden) {
      badge.hidden = false;
    }
  } finally {
    applyingDom = false;
  }
}

function applyPortrait(idOrItem) {
  const item = typeof idOrItem === 'string'
    ? entries.find(x => x.id === idOrItem)
    : idOrItem;
  if (!item || !item.file) return false;
  if (item.category === 'guests') {
    return applyGuestHeroine(item);
  }
  // 解決互斥：若玩家目前處於客串 AI 娘身分，套用 Claude娘典藏立繪時先還原正宮名稱與人設
  if (!isClaudeHeroineActive()) {
    try {
      window.__multiCharStudio?.resetMainHeroineToClaude?.();
    } catch (_) {}
  }
  if (readSavedBg()) {
    writeSavedBg(null);
    syncBgDom();
  }
  writeSavedPortrait(item);
  syncPortraitDom();
  renderGallerySection();
  refreshLightboxUi();
  return true;
}

function clearPortrait({ triggerNativeReset = false } = {}) {
  const hadSaved = Boolean(readSavedPortrait());
  writeSavedPortrait(null);
  if (triggerNativeReset) {
    const resetBtn = document.getElementById('resetCharacterPortraitBtn');
    if (resetBtn) {
      try { resetBtn.click(); } catch (_) {}
    }
  }
  if (hadSaved) {
    applyingDom = true;
    try {
      const tab = document.getElementById('tab-story');
      const storyImg = document.getElementById('storyPortrait');
      const profileImg = document.getElementById('profilePortrait');
      const badge = document.getElementById('customPortraitBadge');
      if (storyImg) storyImg.src = DEFAULT_PORTRAIT_SRC;
      if (profileImg) profileImg.src = DEFAULT_PORTRAIT_SRC;
      if (tab) {
        tab.classList.remove('has-custom-portrait', 'is-transparent-portrait');
      }
      if (badge) badge.hidden = true;
    } finally {
      applyingDom = false;
    }
  }
  renderGallerySection();
  refreshLightboxUi();
  return true;
}

function applyBackground(idOrItem) {
  const item = typeof idOrItem === 'string'
    ? entries.find(x => x.id === idOrItem)
    : idOrItem;
  if (!item || !item.file) return false;
  if (readSavedPortrait()) {
    clearPortrait({ triggerNativeReset: true });
  }
  writeSavedBg(item);
  syncBgDom();
  renderGallerySection();
  refreshLightboxUi();
  return true;
}

function clearBackground() {
  writeSavedBg(null);
  syncBgDom();
  renderGallerySection();
  refreshLightboxUi();
  return true;
}

function openGalleryTab() {
  const section = document.getElementById('artGallerySection');
  const hostPanel = section?.closest?.('.tab-panel[id^="tab-"]');
  const tabKey = hostPanel ? hostPanel.id.slice(4) : 'settings';
  const tabBtn =
    document.querySelector(`.tab-btn[data-tab="${tabKey}"]`) ||
    document.querySelector('[data-tab="settings"]') ||
    document.querySelector('[data-tab="album"]');
  if (tabBtn) tabBtn.click();
  setTimeout(() => {
    document.getElementById('artGallerySection')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, 60);
}

function filteredEntries() {
  if (activeCategory === 'all') return entries;
  return entries.filter(x => x.category === activeCategory);
}

function ensureLightbox() {
  let lb = document.getElementById('artGalleryLightbox');
  if (lb) return lb;
  lb = document.createElement('div');
  lb.id = 'artGalleryLightbox';
  lb.className = 'art-gallery-lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', '典藏素材大圖檢視');
  lb.hidden = true;
  lb.innerHTML = `
    <button id="artGalleryLbPrev" class="album-lightbox-arrow prev" type="button" aria-label="上一張素材">‹</button>
    <div class="art-gallery-lightbox-stage">
      <img id="artGalleryLbImg" alt="">
      <div class="art-gallery-lightbox-bar">
        <div class="art-gallery-lightbox-meta">
          <strong id="artGalleryLbTitle"></strong>
          <span id="artGalleryLbTag" class="art-gallery-tag"></span>
        </div>
        <div class="art-gallery-lightbox-actions">
          <button id="artGalleryLbApplyBtn" class="art-gallery-btn is-primary" type="button">套用為自訂立繪</button>
          <button id="artGalleryLbResetBtn" class="art-gallery-btn" type="button">還原預設立繪</button>
          <button id="artGalleryLbBgBtn" class="art-gallery-btn is-primary" type="button" hidden>設為舞台背景</button>
          <button id="artGalleryLbResetBgBtn" class="art-gallery-btn" type="button" hidden>還原預設背景</button>
        </div>
      </div>
    </div>
    <button id="artGalleryLbNext" class="album-lightbox-arrow next" type="button" aria-label="下一張素材">›</button>
    <button id="artGalleryLbClose" class="art-gallery-lb-close" type="button" aria-label="關閉檢視">✕</button>
  `;
  document.body.appendChild(lb);

  lb.querySelector('#artGalleryLbClose').onclick = closeLightbox;
  lb.querySelector('#artGalleryLbPrev').onclick = () => stepLightbox(-1);
  lb.querySelector('#artGalleryLbNext').onclick = () => stepLightbox(1);
  lb.onclick = e => {
    if (e.target === lb) closeLightbox();
  };
  lb.querySelector('#artGalleryLbApplyBtn').onclick = () => {
    const item = filteredEntries()[lightboxIndex];
    if (item) applyPortrait(item);
  };
  lb.querySelector('#artGalleryLbResetBtn').onclick = () => {
    clearPortrait({ triggerNativeReset: true });
  };
  lb.querySelector('#artGalleryLbBgBtn').onclick = () => {
    const item = filteredEntries()[lightboxIndex];
    if (!item) return;
    const savedBg = readSavedBg();
    if (savedBg && savedBg.id === item.id) clearBackground();
    else applyBackground(item);
  };
  lb.querySelector('#artGalleryLbResetBgBtn').onclick = () => {
    clearBackground();
  };
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
    else if (e.key === 'ArrowRight') stepLightbox(1);
  });
  return lb;
}

function refreshLightboxUi() {
  const lb = document.getElementById('artGalleryLightbox');
  if (!lb || lb.hidden) return;
  const list = filteredEntries();
  const item = list[lightboxIndex];
  if (!item) return;

  const img = lb.querySelector('#artGalleryLbImg');
  const titleEl = lb.querySelector('#artGalleryLbTitle');
  const tagEl = lb.querySelector('#artGalleryLbTag');
  const applyBtn = lb.querySelector('#artGalleryLbApplyBtn');
  const resetPortraitBtn = lb.querySelector('#artGalleryLbResetBtn');
  const bgBtn = lb.querySelector('#artGalleryLbBgBtn');
  const resetBgBtn = lb.querySelector('#artGalleryLbResetBgBtn');
  const saved = readSavedPortrait();
  const savedBg = readSavedBg();
  const isGuest = item.category === 'guests';
  const isApplied = isGuest ? isGuestHeroineActive(item) : Boolean(saved && saved.id === item.id);
  const isBgApplied = savedBg && savedBg.id === item.id;

  img.src = 'assets/' + item.file;
  img.alt = item.title;
  img.classList.toggle('is-cutout', Boolean(item.transparent));
  titleEl.textContent = item.title;
  tagEl.textContent = isGuest
    ? (item.transparent ? '客串 AI 娘（透明去背）' : '客串 AI 娘')
    : (item.transparent ? '透明去背 PNG' : (item.category === 'portraits' ? 'Claude娘立繪' : item.category === 'refs' ? '三視圖設定稿' : '劇情／換裝 CG'));
  applyBtn.hidden = item.category !== 'portraits' && !isGuest;
  applyBtn.textContent = isGuest
    ? (isApplied ? '✓ 體驗中' : '👑 體驗替換')
    : (isApplied ? '✓ 目前使用中' : '套用為自訂立繪');
  applyBtn.classList.toggle('is-applied', Boolean(isApplied));
  if (resetPortraitBtn) resetPortraitBtn.hidden = !(item.category === 'portraits' || isGuest || saved || !isClaudeHeroineActive());

  if (bgBtn) {
    bgBtn.hidden = item.category !== 'cgs';
    bgBtn.textContent = isBgApplied ? '✓ 目前舞台背景' : '設為舞台背景';
    bgBtn.classList.toggle('is-applied', Boolean(isBgApplied));
  }
  if (resetBgBtn) resetBgBtn.hidden = !savedBg;

  lb.querySelector('#artGalleryLbPrev').disabled = list.length < 2;
  lb.querySelector('#artGalleryLbNext').disabled = list.length < 2;
}

function openLightbox(indexOrId) {
  const list = filteredEntries();
  const idx = typeof indexOrId === 'number'
    ? indexOrId
    : list.findIndex(x => x.id === indexOrId);
  if (idx < 0 || idx >= list.length) return false;
  lightboxIndex = idx;
  const lb = ensureLightbox();
  lb.hidden = false;
  refreshLightboxUi();
  return true;
}

function stepLightbox(delta) {
  const list = filteredEntries();
  if (list.length < 2) return;
  lightboxIndex = (lightboxIndex + delta + list.length) % list.length;
  refreshLightboxUi();
}

function closeLightbox() {
  const lb = document.getElementById('artGalleryLightbox');
  if (lb) lb.hidden = true;
}

function renderGallerySection() {
  const section = document.getElementById('artGallerySection');
  if (!section) return;
  const saved = readSavedPortrait();
  const savedBg = readSavedBg();
  const statusEl = section.querySelector('#artGalleryStatus');
  const resetBtn = section.querySelector('#artGalleryResetBtn');
  const resetBgBtn = section.querySelector('#artGalleryResetBgBtn');
  const filtersEl = section.querySelector('#artGalleryFilters');
  const gridEl = section.querySelector('#artGalleryGrid');

  if (statusEl) {
    const pText = saved
      ? `立繪：${saved.title}${saved.transparent ? '（透明去背）' : ''}`
      : '立繪：故事原設定';
    const bText = savedBg ? ` ｜ 背景：${savedBg.title}` : '';
    statusEl.textContent = `${pText}${bText}`;
  }
  if (resetBtn) {
    resetBtn.hidden = !saved;
  }
  if (resetBgBtn) {
    resetBgBtn.hidden = !savedBg;
  }

  filtersEl.innerHTML = '';
  for (const cat of CATEGORY_LABELS) {
    const count = cat.key === 'all' ? entries.length : entries.filter(x => x.category === cat.key).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'art-gallery-filter-btn' + (activeCategory === cat.key ? ' is-active' : '');
    btn.dataset.category = cat.key;
    btn.textContent = `${cat.label}（${count}）`;
    btn.onclick = () => {
      activeCategory = cat.key;
      renderGallerySection();
    };
    filtersEl.appendChild(btn);
  }

  gridEl.innerHTML = '';
  const list = filteredEntries();
  list.forEach((item, idx) => {
    const isGuest = item.category === 'guests';
    const isApplied = isGuest ? isGuestHeroineActive(item) : Boolean(saved && saved.id === item.id);
    const isBgApplied = savedBg && savedBg.id === item.id;
    const card = document.createElement('article');
    card.className = 'art-gallery-card' + ((isApplied || isBgApplied) ? ' is-applied' : '');
    card.dataset.galleryId = item.id;
    card.dataset.category = item.category;

    const thumbWrap = document.createElement('button');
    thumbWrap.type = 'button';
    thumbWrap.className = 'art-gallery-thumb-btn' + (item.transparent ? ' is-cutout-bg' : '');
    thumbWrap.setAttribute('aria-label', `檢視 ${item.title}`);
    thumbWrap.onclick = () => openLightbox(idx);

    const img = document.createElement('img');
    img.src = 'assets/' + item.file;
    img.alt = item.title;
    img.loading = 'lazy';
    thumbWrap.appendChild(img);

    if (item.transparent) {
      const pill = document.createElement('span');
      pill.className = 'art-gallery-cutout-pill';
      pill.textContent = '透明去背';
      thumbWrap.appendChild(pill);
    }

    const body = document.createElement('div');
    body.className = 'art-gallery-card-body';

    const title = document.createElement('div');
    title.className = 'art-gallery-card-title';
    title.textContent = item.title;
    title.title = item.title;
    body.appendChild(title);

    const actions = document.createElement('div');
    actions.className = 'art-gallery-card-actions';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'art-gallery-btn';
    viewBtn.textContent = '檢視';
    viewBtn.onclick = () => openLightbox(idx);
    actions.appendChild(viewBtn);

    if (item.category === 'portraits') {
      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'art-gallery-btn is-primary' + (isApplied ? ' is-applied' : '');
      applyBtn.dataset.applyPortrait = item.id;
      applyBtn.textContent = isApplied ? '使用中' : '套用立繪';
      applyBtn.onclick = () => applyPortrait(item);
      actions.appendChild(applyBtn);
    } else if (isGuest) {
      const guestBtn = document.createElement('button');
      guestBtn.type = 'button';
      guestBtn.className = 'art-gallery-btn is-primary' + (isApplied ? ' is-applied' : '');
      guestBtn.dataset.applyGuest = item.heroineId || item.id;
      guestBtn.textContent = isApplied ? '體驗中' : '👑 體驗替換';
      guestBtn.onclick = () => applyGuestHeroine(item);
      actions.appendChild(guestBtn);
    } else if (item.category === 'cgs') {
      const bgBtn = document.createElement('button');
      bgBtn.type = 'button';
      bgBtn.className = 'art-gallery-btn is-primary' + (isBgApplied ? ' is-applied' : '');
      bgBtn.dataset.applyBg = item.id;
      bgBtn.textContent = isBgApplied ? '背景中' : '設為背景';
      bgBtn.onclick = () => (isBgApplied ? clearBackground() : applyBackground(item));
      actions.appendChild(bgBtn);
    }

    body.appendChild(actions);
    card.appendChild(thumbWrap);
    card.appendChild(body);
    gridEl.appendChild(card);
  });
}

function mountGallerySection() {
  if (document.getElementById('artGallerySection')) return;
  const anchor = document.getElementById('albumLightbox') || document.getElementById('albumGrid');
  if (!anchor || !anchor.parentNode) return;

  const section = document.createElement('section');
  section.id = 'artGallerySection';
  section.className = 'art-gallery-section';
  section.innerHTML = `
    <div class="art-gallery-head">
      <div>
        <h2>典藏美術與立繪素材庫</h2>
        <p id="artGalleryStatus" class="note"></p>
      </div>
      <div class="art-gallery-head-actions">
        <button id="artGalleryResetBtn" class="art-gallery-btn" type="button" hidden>還原預設立繪</button>
        <button id="artGalleryResetBgBtn" class="art-gallery-btn" type="button" hidden>還原預設背景</button>
      </div>
    </div>
    <div id="artGalleryFilters" class="art-gallery-filters" role="tablist" aria-label="素材分類篩選"></div>
    <div id="artGalleryGrid" class="art-gallery-grid"></div>
  `;
  section.querySelector('#artGalleryResetBtn').onclick = () => clearPortrait({ triggerNativeReset: true });
  section.querySelector('#artGalleryResetBgBtn').onclick = () => clearBackground();
  anchor.parentNode.insertBefore(section, anchor.nextSibling);
}

function installObservers() {
  const tab = document.getElementById('tab-story');
  const storyImg = document.getElementById('storyPortrait');
  const resetBtn = document.getElementById('resetCharacterPortraitBtn');
  const fileInput = document.getElementById('characterPortraitInput');

  if (tab && typeof MutationObserver === 'function') {
    const tabObs = new MutationObserver(() => {
      if (!applyingDom && readSavedPortrait()) syncPortraitDom();
      if (!applyingBgDom && readSavedBg()) syncBgDom();
    });
    tabObs.observe(tab, { attributes: true, attributeFilter: ['class'] });
  }
  if (storyImg && typeof MutationObserver === 'function') {
    const imgObs = new MutationObserver(() => {
      if (!applyingDom && readSavedPortrait()) syncPortraitDom();
    });
    imgObs.observe(storyImg, { attributes: true, attributeFilter: ['src'] });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => clearPortrait({ triggerNativeReset: false }));
  }
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        clearPortrait({ triggerNativeReset: false });
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('heroine:changed', () => {
      renderGallerySection();
      refreshLightboxUi();
    });
  }
}

async function init() {
  installObservers();
  syncPortraitDom();
  syncBgDom();
  try {
    const res = await fetch(CONFIG_URL);
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data?.entries)) {
      entries = data.entries;
      mountGallerySection();
      renderGallerySection();
    }
  } catch (_) {
    // 離線或測試精簡環境略過網路錯誤
  }
}

const ready = typeof document !== 'undefined'
  ? (document.readyState === 'loading'
    ? new Promise(r => document.addEventListener('DOMContentLoaded', () => init().finally(r), { once: true }))
    : init())
  : Promise.resolve();

if (typeof window !== 'undefined') {
  window.__artGallery = {
    getEntries: () => entries.map(x => ({ ...x })),
    applyPortrait,
    clearPortrait: () => clearPortrait({ triggerNativeReset: true }),
    applyBackground,
    clearBackground,
    openGalleryTab,
    openLightbox,
    closeLightbox,
    ready,
  };
}
