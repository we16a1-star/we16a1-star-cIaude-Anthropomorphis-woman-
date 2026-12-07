/**
 * ending-cards.js — AI 結局紀念明信片與回憶收藏冊
 *
 * 依每輪真實遊戲歷程與 AI 即時生成的結語／正文動態生成明信片，
 * 支援離線瀏覽收藏冊與 Canvas 1200x675 高解析 PNG 匯出（零寫死固定劇情）。
 */

export const ENDING_CARDS_STORAGE_KEY = 'claude_novel_ending_cards_v1';
const MAX_STORED_CARDS = 40;

const HEROINE_PORTRAIT_FALLBACKS = Object.freeze([
  { match: /gpt|白龍/i, file: 'assets/ai-girls/stage/gpt_dragon.webp', color: '#4f8fe8' },
  { match: /deepseek|深海/i, file: 'assets/ai-girls/stage/deepseek_whale.webp', color: '#2b6cb0' },
  { match: /gemini|星芒/i, file: 'assets/ai-girls/stage/gemini_starcat.webp', color: '#a86be8' },
  { match: /千問|qwen|青花/i, file: 'assets/ai-girls/stage/qwen_fan.webp', color: '#2c9a92' },
  { match: /kimi|三稜鏡/i, file: 'assets/ai-girls/stage/kimi_prism.webp', color: '#6b72d6' },
  { match: /grok|戰斧/i, file: 'assets/ai-girls/stage/grok_vampaxe.webp', color: '#c43e5a' },
  { match: /glm|z娘|黑狐|智譜/i, file: 'assets/ai-girls/stage/glm_z.webp', color: '#7858c8' }
]);

export function resolvePostcardPortrait(heroineName = '', explicitUrl = '') {
  const custom = String(explicitUrl || '').trim();
  if (custom) return { url: custom, color: '' };
  const name = String(heroineName || '').trim();
  for (const item of HEROINE_PORTRAIT_FALLBACKS) {
    if (item.match.test(name)) {
      return { url: item.file, color: item.color };
    }
  }
  return { url: 'assets/portrait.webp', color: '#c89b3c' };
}

export function extractHighlightQuote(narration = '', endingText = '', maxLen = 110) {
  const src = String(endingText || '').trim() || String(narration || '').trim();
  if (!src) return '';
  const cleaned = src
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*_#`>]/g, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  // 優先擷取對話引號內最具畫面感的一句，否則擷取首個完整句段
  const dialogueMatch = cleaned.match(/[「『"]([^「『"」』]{8,90})[」』"]/);
  const candidate = dialogueMatch ? `「${dialogueMatch[1].trim()}」` : cleaned;
  if (candidate.length <= maxLen) return candidate;

  const cut = candidate.slice(0, maxLen - 1);
  const lastStop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('！'), cut.lastIndexOf('？'), cut.lastIndexOf('，'), cut.lastIndexOf('. '));
  if (lastStop >= Math.floor(maxLen * 0.45)) {
    return cut.slice(0, lastStop + 1).trim();
  }
  return `${cut.trim()}…`;
}

export function buildEndingCardRecord(turnPayload = {}, overrides = {}) {
  const nowIso = new Date().toISOString();
  const heroineName = String(overrides.heroineName || turnPayload.characterName || 'Claude娘').trim() || 'Claude娘';
  const portraitInfo = resolvePostcardPortrait(heroineName, overrides.portraitUrl || turnPayload.portraitUrl);
  const themeColor = String(overrides.themeColor || turnPayload.themeColor || portraitInfo.color || '#c89b3c').trim();
  const quote = String(overrides.quote || extractHighlightQuote(turnPayload.narration, turnPayload.endingText)).trim()
    || `${heroineName} · ${nowIso.slice(0, 10)}`;
  const affection = Math.max(0, Math.min(100, Math.round((Number(turnPayload.affection) || 0) * 10) / 10));
  const stageTitle = String(turnPayload.stageTitle || '').trim();
  const day = Math.max(1, Math.round(Number(turnPayload.clockDay) || 1));
  const turnCount = Math.max(1, Math.round(Number(turnPayload.turnCount) || 1));

  return {
    id: overrides.id || `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: overrides.createdAt || nowIso,
    heroineName,
    quote,
    affection,
    stageTitle,
    day,
    turnCount,
    emotion: String(turnPayload.emotion || 'neutral').trim(),
    themeColor,
    portraitUrl: portraitInfo.url,
    isEnding: Boolean(turnPayload.ending || overrides.isEnding)
  };
}

export function loadEndingCards(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const raw = storage?.getItem?.(ENDING_CARDS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((x) => x && typeof x === 'object' && x.id) : [];
  } catch (_) {
    return [];
  }
}

export function saveEndingCard(record, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!record || typeof record !== 'object') return loadEndingCards(storage);
  const current = loadEndingCards(storage).filter((x) => x.id !== record.id);
  const next = [record, ...current].slice(0, MAX_STORED_CARDS);
  try {
    storage?.setItem?.(ENDING_CARDS_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}

export function deleteEndingCard(id, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const next = loadEndingCards(storage).filter((x) => x.id !== id);
  try {
    storage?.setItem?.(ENDING_CARDS_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
  return next;
}

function wrapCanvasText(ctx, text, maxWidth) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderPostcardPngDataUrl(card) {
  if (typeof document === 'undefined' || !card) return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 底圖與紋框
  const [frameImg, portraitImg] = await Promise.all([
    loadImage('assets/ui-postcard-frame.webp'),
    loadImage(card.portraitUrl || 'assets/portrait.webp')
  ]);

  if (frameImg) {
    ctx.drawImage(frameImg, 0, 0, 1200, 675);
  } else {
    ctx.fillStyle = '#fbf4e4';
    ctx.fillRect(0, 0, 1200, 675);
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 1152, 627);
  }

  const accent = card.themeColor || '#c89b3c';

  // 左側立繪框
  const px = 86;
  const py = 92;
  const pw = 360;
  const ph = 490;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 16);
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  if (portraitImg) {
    const scale = Math.max(pw / portraitImg.width, ph / portraitImg.height);
    const dw = portraitImg.width * scale;
    const dh = portraitImg.height * scale;
    ctx.drawImage(portraitImg, px + (pw - dw) / 2, py + Math.max(0, (ph - dh) * 0.25), dw, dh);
  }
  ctx.restore();

  // 右側標題、引文與印記
  const rx = 494;
  const maxW = 610;
  ctx.fillStyle = accent;
  ctx.font = '600 18px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(card.isEnding ? 'ENDING COMMEMORATIVE POSTCARD' : 'MEMORY MOMENT POSTCARD', rx, 134);

  ctx.fillStyle = '#2b2118';
  ctx.font = '700 44px "Noto Serif TC", "PMingLiU", serif';
  ctx.fillText(card.heroineName || 'Claude娘', rx, 192);

  // 分隔線
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx, 214);
  ctx.lineTo(rx + 260, 214);
  ctx.stroke();

  // AI 生成引文
  ctx.fillStyle = '#3d2f23';
  ctx.font = '500 28px "Noto Serif TC", "Microsoft JhengHei", serif';
  const lines = wrapCanvasText(ctx, card.quote, maxW).slice(0, 6);
  let y = 274;
  for (const line of lines) {
    ctx.fillText(line, rx, y);
    y += 44;
  }

  // 底部數值徽章列
  const metaY = 532;
  const stageText = card.stageTitle ? ` · ${card.stageTitle}` : '';
  const summary = `第 ${card.day} 天 · 第 ${card.turnCount} 回合 · 好感度 ${card.affection}${stageText}`;
  ctx.fillStyle = '#5c4938';
  ctx.font = '600 20px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(summary, rx, metaY);

  ctx.fillStyle = '#8b7358';
  ctx.font = '500 16px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.fillText(`Claude娘的圖書館 · ${String(card.createdAt || '').slice(0, 10)}`, rx, 568);

  return canvas.toDataURL('image/png');
}

export function createEndingCardsController({
  doc = typeof document !== 'undefined' ? document : null,
  bus = typeof window !== 'undefined' ? window.__claudeBus : null,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
} = {}) {
  if (!doc) return { destroy() {} };

  let lastTurnPayload = null;
  let selectedId = '';
  let revealTimer = 0;

  const statusBar = doc.querySelector('#tab-story .story-tool-status') || doc.querySelector('#tab-story .game-screen');
  let openBtn = doc.getElementById('galPostcardOpenBtn');
  if (statusBar && !openBtn) {
    openBtn = doc.createElement('button');
    openBtn.id = 'galPostcardOpenBtn';
    openBtn.type = 'button';
    openBtn.className = 'gal-postcard-pill';
    openBtn.textContent = '📸 回憶明信片';
    openBtn.title = '查看收集到的結局與瞬間明信片，或收藏目前時刻';
    statusBar.appendChild(openBtn);
  }

  let modal = doc.getElementById('galPostcardModal');
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = 'galPostcardModal';
    modal.className = 'gal-postcard-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '結局與回憶明信片收藏冊');
    modal.hidden = true;
    modal.innerHTML = `
      <div class="gal-postcard-dialog">
        <div class="gal-postcard-head">
          <div class="gal-postcard-head-title">
            <strong>📸 結局與回憶明信片收藏冊</strong>
            <span id="galPostcardCount" class="gal-postcard-count">0 張</span>
          </div>
          <button id="galPostcardCloseBtn" type="button" aria-label="關閉明信片收藏冊">✕</button>
        </div>
        <div id="galPostcardPreview" class="gal-postcard-preview">
          <div class="gal-postcard-portrait-wrap">
            <img id="galPostcardPortrait" alt="角色紀念立繪" loading="lazy">
          </div>
          <div class="gal-postcard-content">
            <span id="galPostcardKind" class="gal-postcard-kind">MEMORY POSTCARD</span>
            <h3 id="galPostcardHeroine" class="gal-postcard-heroine">Claude娘</h3>
            <blockquote id="galPostcardQuote" class="gal-postcard-quote"></blockquote>
            <div id="galPostcardMeta" class="gal-postcard-meta"></div>
            <div id="galPostcardDate" class="gal-postcard-date"></div>
          </div>
        </div>
        <div class="gal-postcard-actions">
          <button id="galPostcardSnapBtn" type="button">📸 收藏此刻瞬間</button>
          <button id="galPostcardExportBtn" type="button">💾 匯出 1200×675 PNG</button>
          <button id="galPostcardDeleteBtn" type="button">🗑 刪除此卡</button>
          <span id="galPostcardStatus" class="gal-postcard-status" role="status" aria-live="polite"></span>
        </div>
        <div id="galPostcardStrip" class="gal-postcard-strip" aria-label="已收藏明信片列表"></div>
      </div>
    `;
    doc.body.appendChild(modal);
  }

  const countEl = modal.querySelector('#galPostcardCount');
  const closeBtn = modal.querySelector('#galPostcardCloseBtn');
  const previewEl = modal.querySelector('#galPostcardPreview');
  const portraitEl = modal.querySelector('#galPostcardPortrait');
  const kindEl = modal.querySelector('#galPostcardKind');
  const heroineEl = modal.querySelector('#galPostcardHeroine');
  const quoteEl = modal.querySelector('#galPostcardQuote');
  const metaEl = modal.querySelector('#galPostcardMeta');
  const dateEl = modal.querySelector('#galPostcardDate');
  const snapBtn = modal.querySelector('#galPostcardSnapBtn');
  const exportBtn = modal.querySelector('#galPostcardExportBtn');
  const deleteBtn = modal.querySelector('#galPostcardDeleteBtn');
  const statusEl = modal.querySelector('#galPostcardStatus');
  const stripEl = modal.querySelector('#galPostcardStrip');

  function getFallbackLivePayload() {
    if (lastTurnPayload) return lastTurnPayload;
    const heroine = doc.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
    const affRaw = Number(doc.getElementById('affProgress')?.value);
    const portraitSrc = doc.querySelector('#storyPortraitAnimHost img, .story-portrait img')?.getAttribute('src') || '';
    const lastText = Array.from(doc.querySelectorAll('#history .msg.ai, .story-line-text')).pop()?.textContent?.trim() || '';
    return {
      characterName: heroine,
      affection: Number.isFinite(affRaw) ? affRaw : 50,
      narration: lastText,
      portraitUrl: portraitSrc,
      clockDay: 1,
      turnCount: 1
    };
  }

  function renderGallery() {
    const cards = loadEndingCards(storage);
    if (countEl) countEl.textContent = `${cards.length} 張`;
    let active = cards.find((c) => c.id === selectedId) || cards[0] || null;
    if (!active) {
      active = buildEndingCardRecord(getFallbackLivePayload(), { id: 'preview-temp' });
    } else {
      selectedId = active.id;
    }

    if (previewEl) previewEl.style.setProperty('--postcard-accent', active.themeColor || '#c89b3c');
    if (portraitEl) {
      portraitEl.dataset.fallback = '';
      portraitEl.onerror = () => {
        if (!portraitEl.dataset.fallback) {
          portraitEl.dataset.fallback = '1';
          portraitEl.src = 'assets/portrait.webp';
        }
      };
      portraitEl.src = active.portraitUrl || resolvePostcardPortrait(active.heroineName).url;
      portraitEl.alt = `${active.heroineName} 紀念立繪`;
    }
    if (kindEl) kindEl.textContent = active.isEnding ? '✦ ENDING COMMEMORATIVE POSTCARD' : '✧ MEMORY MOMENT POSTCARD';
    if (heroineEl) heroineEl.textContent = active.heroineName || 'Claude娘';
    if (quoteEl) quoteEl.textContent = active.quote || '（尚無劇情引文，進入故事並完成任一回合即可自動擷取此刻台詞。）';
    if (metaEl) {
      const stagePart = active.stageTitle ? ` · ${active.stageTitle}` : '';
      metaEl.textContent = `第 ${active.day} 天 · 第 ${active.turnCount} 回合 · 好感度 ${active.affection}${stagePart}`;
    }
    if (dateEl) dateEl.textContent = `${String(active.createdAt || '').slice(0, 10)}`;

    const hasSaved = cards.length > 0;
    if (exportBtn) exportBtn.disabled = false;
    if (deleteBtn) deleteBtn.disabled = !hasSaved;

    if (stripEl) {
      stripEl.replaceChildren();
      if (!cards.length) {
        const empty = doc.createElement('p');
        empty.className = 'gal-postcard-empty';
        empty.textContent = '目前尚未收藏正式明信片：抵達故事結局會自動收藏，也可點擊上方「📸 收藏此刻瞬間」隨時紀念。';
        stripEl.appendChild(empty);
      } else {
        for (const item of cards) {
          const btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'gal-postcard-thumb' + (item.id === active.id ? ' is-active' : '');
          btn.innerHTML = `<span class="gal-thumb-name"></span><small class="gal-thumb-quote"></small>`;
          btn.querySelector('.gal-thumb-name').textContent = `${item.isEnding ? '✦ ' : ''}${item.heroineName} · 第${item.day}天`;
          btn.querySelector('.gal-thumb-quote').textContent = item.quote;
          btn.onclick = () => {
            selectedId = item.id;
            renderGallery();
          };
          stripEl.appendChild(btn);
        }
      }
    }
    return active;
  }

  function openModal(cardId = '') {
    if (cardId) selectedId = cardId;
    renderGallery();
    modal.hidden = false;
    try { window.__vnSfx?.play?.('book'); } catch (_) {}
  }

  function closeModal() {
    modal.hidden = true;
  }

  function captureMoment(payloadOverride = null, isEndingAuto = false) {
    const base = payloadOverride || getFallbackLivePayload();
    const record = buildEndingCardRecord(base, { isEnding: Boolean(isEndingAuto || base?.ending) });
    saveEndingCard(record, storage);
    selectedId = record.id;
    renderGallery();
    if (statusEl) {
      statusEl.textContent = isEndingAuto ? '已自動收藏本局結局紀念明信片。' : '已收藏此刻回憶明信片。';
    }
    return record;
  }

  if (openBtn) openBtn.onclick = () => openModal();
  if (closeBtn) closeBtn.onclick = closeModal;
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) closeModal();
  });
  doc.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !modal.hidden) closeModal();
  });

  if (snapBtn) {
    snapBtn.onclick = () => {
      try { window.__vnSfx?.play?.('unlock'); } catch (_) {}
      captureMoment(null, false);
    };
  }

  if (deleteBtn) {
    deleteBtn.onclick = () => {
      if (!selectedId) return;
      deleteEndingCard(selectedId, storage);
      selectedId = '';
      renderGallery();
      if (statusEl) statusEl.textContent = '已從收藏冊移除這張明信片。';
    };
  }

  if (exportBtn) {
    exportBtn.onclick = async () => {
      const card = renderGallery();
      if (statusEl) statusEl.textContent = '正在繪製 1200×675 高解析明信片 PNG…';
      try {
        const url = await renderPostcardPngDataUrl(card);
        if (!url) throw new Error('畫布匯出失敗');
        const a = doc.createElement('a');
        a.href = url;
        a.download = `claude-library-postcard-${String(card.createdAt || '').slice(0, 10) || 'card'}.png`;
        a.click();
        if (statusEl) statusEl.textContent = '已匯出 1200×675 PNG 明信片！';
      } catch (err) {
        if (statusEl) statusEl.textContent = `匯出失敗：${err?.message || err}`;
      }
    };
  }

  const unsub = bus && typeof bus.on === 'function'
    ? bus.on('turn:applied', (payload = {}) => {
        lastTurnPayload = payload;
        if (payload.ending && !payload.gameOver) {
          const rec = captureMoment(payload, true);
          clearTimeout(revealTimer);
          revealTimer = setTimeout(() => {
            openModal(rec.id);
          }, 900);
        }
      })
    : () => {};

  return {
    openModal,
    closeModal,
    captureMoment,
    renderGallery,
    destroy() {
      clearTimeout(revealTimer);
      try { unsub(); } catch (_) {}
    }
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const boot = () => {
    window.__endingCards = createEndingCardsController({
      doc: document,
      bus: window.__claudeBus || null,
      storage: typeof localStorage !== 'undefined' ? localStorage : null
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
