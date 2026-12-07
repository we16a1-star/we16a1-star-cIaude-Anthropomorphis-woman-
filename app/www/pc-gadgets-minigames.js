// PC 端電子產品終端（角色即時通訊機／電子備忘錄／迷你遊樂場小遊戲）
// 獨立模組，透過 pluginRegistry onPrompt / onTurn 與多角色系統及 AI 劇情走向連動。

import {
  PIECE_GLYPHS,
  sqToAlgebraic,
  createInitialChessState,
  getLegalMoves,
  applyMove,
  getGameStatus,
  chooseAiMove,
} from './chess-engine.js';
import {
  GO_BOARD_SIZE,
  GO_STAR_POINTS,
  isQwenHeroine,
  goCoordLabel,
  createInitialGoState,
  isLegalGoMove,
  applyGoMove,
  applyGoPass,
  applyGoResign,
  getGoStatus,
  scoreGoBoard,
  chooseGoAiMove,
} from './go-engine.js';

/** 依角色名稱決定桌面棋類為「圍棋（千問娘專屬）」或「西洋棋（其他角色）」 */
export function resolveBoardGameMode(heroineName = '') {
  return isQwenHeroine(heroineName) ? 'go' : 'chess';
}

function getActiveHeroineNameFromDom() {
  if (typeof document === 'undefined') return 'Claude娘';
  return (
    document.getElementById('profileCharacterName')?.textContent?.trim() ||
    document.getElementById('profileCharacterNameInput')?.value?.trim() ||
    'Claude娘'
  );
}

function isQwenBoardMode() {
  return resolveBoardGameMode(getActiveHeroineNameFromDom()) === 'go';
}

export const STORAGE_KEY_DEVICE_STATE = 'claude_novel_pc_device_v1';

export const MEMORY_CARD_FACES = Object.freeze([
  { id: 'happy', label: '開心星光', img: 'assets/expressions/happy.webp' },
  { id: 'shy', label: '害羞微紅', img: 'assets/expressions/shy.webp' },
  { id: 'curious', label: '好奇凝視', img: 'assets/expressions/story-curious.webp' },
  { id: 'tender', label: '溫柔微笑', img: 'assets/expressions/story-tender.webp' },
  { id: 'proud', label: '得意叉腰', img: 'assets/expressions/story-proud.webp' },
  { id: 'surprised', label: '驚喜呆住', img: 'assets/expressions/surprised.webp' },
]);

export const DEVICE_BADGE_DEFS = Object.freeze([
  { id: 'first_play', icon: '🎮', title: '初次啟動終端', desc: '完成任一場書庫小遊戲' },
  { id: 'star_catcher', icon: '✨', title: '星芒捕手', desc: '《星芒接接樂》單局達 120 分以上' },
  { id: 'memory_master', icon: '🃏', title: '過目不忘', desc: '《魔導書配對》於 10 步內完成' },
  { id: 'puzzle_restorer', icon: '🧩', title: '畫卷修復師', desc: '復原《典藏畫作 3×3 拼圖》' },
  { id: 'chess_victor', icon: '♟', title: '書庫棋士', desc: '在《西洋棋對弈》或《青花圍棋手談》戰勝角色 AI' },
]);

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/**
 * 洗牌產生 12 張（6 對）成對的記憶配對卡面。
 */
export function createShuffledMemoryDeck(rng = Math.random) {
  const deck = [];
  for (const face of MEMORY_CARD_FACES) {
    deck.push({ uid: `${face.id}_a`, pairId: face.id, label: face.label, img: face.img });
    deck.push({ uid: `${face.id}_b`, pairId: face.id, label: face.label, img: face.img });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * 計算 3×3 拼圖陣列（數字 1..8 與空白格 0）的逆序數。
 */
export function countSlidePuzzleInversions(tiles = []) {
  const nums = tiles.filter((n) => n !== 0);
  let inv = 0;
  for (let i = 0; i < nums.length; i += 1) {
    for (let j = i + 1; j < nums.length; j += 1) {
      if (nums[i] > nums[j]) inv += 1;
    }
  }
  return inv;
}

/**
 * 3×3 滑塊拼圖在偶數逆序數且尚未完成時保證可解。
 */
export function isSlidePuzzleSolvable(tiles = []) {
  if (!Array.isArray(tiles) || tiles.length !== 9) return false;
  return countSlidePuzzleInversions(tiles) % 2 === 0;
}

/**
 * 透過合法空白格移動產生保證可解且非完成態的 3×3 拼圖開局。
 */
export function createSolvableSlidePuzzle(steps = 36, rng = Math.random) {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let blank = 8;
  let prevBlank = -1;
  for (let s = 0; s < steps; s += 1) {
    const row = Math.floor(blank / 3);
    const col = blank % 3;
    const neighbors = [];
    if (row > 0) neighbors.push(blank - 3);
    if (row < 2) neighbors.push(blank + 3);
    if (col > 0) neighbors.push(blank - 1);
    if (col < 2) neighbors.push(blank + 1);
    const candidates = neighbors.filter((n) => n !== prevBlank);
    const pick = candidates[Math.floor(rng() * candidates.length)] ?? neighbors[0];
    [tiles[blank], tiles[pick]] = [tiles[pick], tiles[blank]];
    prevBlank = blank;
    blank = pick;
  }
  if (tiles.every((v, i) => v === (i === 8 ? 0 : i + 1))) {
    // 避免極罕見剛好回到已解狀態，交換合法兩對維持偶數逆序
    [tiles[0], tiles[1], tiles[3], tiles[4]] = [tiles[1], tiles[0], tiles[4], tiles[3]];
  }
  return tiles;
}

export function buildCharacterReaction({ gameName = '小遊戲', scoreText = '', partnerNames = [] } = {}) {
  const partner = partnerNames.length > 0 ? partnerNames[0] : '';
  if (partner) {
    return `Claude娘：「剛才在書庫終端玩《${gameName}》（${scoreText}）的節奏真不錯呢。」\n${partner}：「我也一直在螢幕旁替你記分喔，下一局要不要換我當你的對手？」`;
  }
  return `Claude娘：「終端顯示《${gameName}》結算（${scoreText}）！沒想到你連書庫裡的小裝置也能玩得這麼熟練呢。」`;
}

export function buildDeviceStoryDirectives({
  pendingChatHint = '',
  pendingGameHint = '',
  memoInject = false,
  memoText = '',
  badges = [],
} = {}) {
  const out = [];
  if (pendingChatHint) {
    out.push(`【書庫電子訊息機即時紀錄（請在主角／夥伴回應中自然承接這則訊息互動）】：${pendingChatHint}`);
  }
  if (pendingGameHint) {
    out.push(`【剛結束的書庫電子小遊戲互動（角色剛一起玩完小遊戲，可自然吐槽、稱讚或提議小賭約）】：${pendingGameHint}`);
  }
  if (memoInject && String(memoText || '').trim()) {
    out.push(`【玩家電子備忘錄裡的線索／約定（適時納入記憶與劇情細節）】：${String(memoText).trim().slice(0, 260)}`);
  }
  if (Array.isArray(badges) && badges.length > 0) {
    out.push(`（玩家於書庫終端解鎖稱號：${badges.slice(0, 4).join('、')}）`);
  }
  return out;
}

export class DeviceStateStore {
  constructor({ storage, storageKey = STORAGE_KEY_DEVICE_STATE } = {}) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
    this.storageKey = storageKey;
  }

  _defaultState() {
    return {
      messages: [
        {
          sender: 'Claude娘',
          fromPlayer: false,
          text: '書庫桌面終端已連線 ✨ 不想只翻書的話，可以在訊息機找我聊天，或打開隔壁的小遊戲機放鬆一下喔。',
          ts: Date.now(),
        },
      ],
      memoText: '',
      memoInject: false,
      pendingChatHint: '',
      pendingGameHint: '',
      badges: [],
      scores: {
        catcherBest: 0,
        memoryBestMoves: 0,
        puzzleBestMoves: 0,
        chessWins: 0,
        goWins: 0,
      },
    };
  }

  read() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return this._defaultState();
      const parsed = JSON.parse(raw);
      const base = this._defaultState();
      return {
        ...base,
        ...parsed,
        messages: Array.isArray(parsed?.messages) ? parsed.messages.slice(-30) : base.messages,
        badges: Array.isArray(parsed?.badges) ? parsed.badges : [],
        scores: { ...base.scores, ...(parsed?.scores || {}) },
      };
    } catch {
      return this._defaultState();
    }
  }

  write(next) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(next));
    } catch {}
    return next;
  }

  patch(fn) {
    const cur = this.read();
    const updated = fn(cur) || cur;
    return this.write(updated);
  }

  unlockBadge(badgeId) {
    if (!badgeId) return false;
    let added = false;
    this.patch((s) => {
      if (!s.badges.includes(badgeId)) {
        s.badges.push(badgeId);
        added = true;
      }
      return s;
    });
    return added;
  }
}

export const deviceStore = new DeviceStateStore();

function getActivePartnersFromPage() {
  const names = [];
  if (window.__multiCharStudio?.store) {
    const chips = [...document.querySelectorAll('#characterCardsBar .card-chip.active span')];
    for (const sp of chips) {
      const n = sp.textContent?.trim();
      if (n && !names.includes(n)) names.push(n);
    }
  }
  return names;
}

function registerDevicePlugin() {
  const reg = window.__claudePlugins || window.__claudeRuntime?.plugins;
  if (!reg || typeof reg.register !== 'function') return false;
  if (reg.get?.('pc-device-minigames')) return true;

  reg.register({
    id: 'pc-device-minigames',
    name: '書庫電子終端與小遊戲連動',
    description: '將隨身訊息機對話、電子備忘錄與書庫小遊戲戰績自然同步至 AI 劇情回應。',
    builtin: true,
    hooks: {
      onPrompt(ctx) {
        const st = deviceStore.read();
        const badgeTitles = st.badges
          .map((id) => DEVICE_BADGE_DEFS.find((b) => b.id === id)?.title)
          .filter(Boolean);
        const dirs = buildDeviceStoryDirectives({
          pendingChatHint: st.pendingChatHint,
          pendingGameHint: st.pendingGameHint,
          memoInject: st.memoInject,
          memoText: st.memoText,
          badges: badgeTitles,
        });
        if (dirs.length && Array.isArray(ctx?.extraDirectives)) {
          ctx.extraDirectives.push(...dirs);
        }
      },
      onTurn() {
        deviceStore.patch((s) => {
          s.pendingChatHint = '';
          s.pendingGameHint = '';
          return s;
        });
      },
    },
  }, { silent: true });

  return true;
}

let activeDeviceTab = 'desktop';
let activeGameId = 'catcher';
let catcherRaf = 0;
let chessAiTimer = 0;
let catcherKeyCleanup = null;

function stopCatcherLoop() {
  if (catcherRaf) {
    cancelAnimationFrame(catcherRaf);
    catcherRaf = 0;
  }
  if (chessAiTimer) {
    clearTimeout(chessAiTimer);
    chessAiTimer = 0;
  }
  if (typeof catcherKeyCleanup === 'function') {
    catcherKeyCleanup();
    catcherKeyCleanup = null;
  }
}

function getLiveClockText() {
  try {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '00:00';
  }
}

function ensureDeviceModal() {
  if (typeof document === 'undefined') return null;
  let modal = document.getElementById('pcDeviceModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'pcDeviceModal';
  modal.className = 'pc-device-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'CLAUDE-DESK OS 桌面應用系統');
  modal.hidden = true;
  modal.innerHTML = `
    <div class="pc-device-shell">
      <div class="pc-device-bar">
        <div class="pc-device-brand">
          <span class="pc-dot"></span>
          <strong>CLAUDE-DESK OS v3.0</strong>
          <small id="pcOsClock">${getLiveClockText()}</small>
        </div>
        <div class="pc-device-tabs">
          <button type="button" class="pc-tab-btn is-active" data-dtab="desktop">🖥️ 桌面</button>
          <button type="button" class="pc-tab-btn" data-dtab="messenger">💬 訊息機</button>
          <button type="button" class="pc-tab-btn" data-dtab="games">🎮 遊戲間</button>
          <button type="button" class="pc-tab-btn" data-dtab="relations">📊 關係</button>
          <button type="button" class="pc-tab-btn" data-dtab="music">🎵 音樂盒</button>
          <button type="button" class="pc-tab-btn" data-dtab="memo">📝 備忘</button>
          <button id="pcOpenSgPhoneBtn" type="button" class="pc-phone-launch-btn" title="開啟手機通訊（回覆簡訊／來電／傳訊，可於設定開關）（P）">📱 手機 (P)</button>
          <button id="pcDeviceCloseBtn" type="button" class="pc-close-btn" aria-label="關閉終端">✕</button>
        </div>
      </div>
      <div class="pc-device-body">
        <div id="pcTabDesktop" class="pc-panel"></div>
        <div id="pcTabMessenger" class="pc-panel" hidden></div>
        <div id="pcTabGames" class="pc-panel" hidden></div>
        <div id="pcTabRelations" class="pc-panel" hidden></div>
        <div id="pcTabMusic" class="pc-panel" hidden></div>
        <div id="pcTabMemo" class="pc-panel" hidden></div>
      </div>
      <div id="pcDesktopDock" class="pc-desktop-dock" aria-label="桌面應用程式列">
        <button type="button" class="pc-dock-btn" data-dock-act="desktop" title="回到桌面啟動器">🖥️<span>桌面</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="messenger" title="角色訊息機">💬<span>訊息</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="chess" title="直接進入西洋棋對弈">♟️<span>西洋棋</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="relations" title="夥伴關係儀表板">📊<span>關係</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="music" title="書庫沉浸音樂盒">🎵<span>音樂</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="atlas" title="AI 即時劇情時間軸 (T)">🗺️<span>時間軸</span></button>
        <button type="button" class="pc-dock-btn" data-dock-act="phone" title="隨身手機通訊 (P)">📱<span>手機</span></button>
      </div>
    </div>
  `;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDeviceModal();
  });
  modal.querySelector('#pcDeviceCloseBtn').onclick = closeDeviceModal;
  const syncPhoneLaunchBtn = () => {
    const b = modal.querySelector('#pcOpenSgPhoneBtn');
    if (!b) return;
    const enabled = window.__steinsPhone?.isEnabled?.() !== false;
    b.textContent = enabled ? '📱 手機 (P)' : '📱 啟用手機';
  };
  const syncBoardDockLabel = () => {
    const dockBtn = modal.querySelector('[data-dock-act="chess"]');
    if (!dockBtn) return;
    const qwenGo = isQwenBoardMode();
    dockBtn.title = qwenGo ? '直接進入千問娘青花圍棋手談' : '直接進入西洋棋對弈';
    dockBtn.innerHTML = qwenGo ? '⚫<span>圍棋</span>' : '♟️<span>西洋棋</span>';
  };
  syncPhoneLaunchBtn();
  syncBoardDockLabel();
  if (typeof window !== 'undefined' && modal.dataset.phoneSyncBound !== '1') {
    modal.dataset.phoneSyncBound = '1';
    window.addEventListener('phone:toggle-changed', syncPhoneLaunchBtn);
    window.addEventListener('heroine:changed', () => {
      syncBoardDockLabel();
      if (!modal.hidden) {
        if (activeDeviceTab === 'desktop') renderDesktopTab();
        else if (activeDeviceTab === 'games') renderGamesTab();
      }
    });
  }
  modal.querySelector('#pcOpenSgPhoneBtn').onclick = () => {
    closeDeviceModal();
    window.__steinsPhone?.open?.('mail', true);
  };
  modal.querySelectorAll('.pc-tab-btn').forEach((btn) => {
    btn.onclick = () => switchDeviceTab(btn.dataset.dtab);
  });
  modal.querySelectorAll('.pc-dock-btn').forEach((btn) => {
    btn.onclick = () => {
      const act = btn.dataset.dockAct;
      if (act === 'chess') {
        activeGameId = 'chess';
        switchDeviceTab('games');
      } else if (act === 'atlas') {
        closeDeviceModal();
        window.__liveStoryAtlas?.open?.('graph');
      } else if (act === 'phone') {
        closeDeviceModal();
        window.__steinsPhone?.open?.('mail', true);
      } else if (act) {
        switchDeviceTab(act);
      }
    };
  });

  (document.body || document.documentElement).appendChild(modal);
  return modal;
}

function switchDeviceTab(tabName) {
  activeDeviceTab = tabName || 'desktop';
  stopCatcherLoop();
  const modal = ensureDeviceModal();
  if (!modal) return;
  const clockEl = modal.querySelector('#pcOsClock');
  if (clockEl) clockEl.textContent = getLiveClockText();
  const dockChess = modal.querySelector('[data-dock-act="chess"]');
  if (dockChess) {
    const qwenGo = isQwenBoardMode();
    dockChess.title = qwenGo ? '直接進入千問娘青花圍棋手談' : '直接進入西洋棋對弈';
    dockChess.innerHTML = qwenGo ? '⚫<span>圍棋</span>' : '♟️<span>西洋棋</span>';
  }
  modal.querySelectorAll('.pc-tab-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.dtab === activeDeviceTab);
  });
  modal.querySelector('#pcTabDesktop').hidden = activeDeviceTab !== 'desktop';
  modal.querySelector('#pcTabMessenger').hidden = activeDeviceTab !== 'messenger';
  modal.querySelector('#pcTabGames').hidden = activeDeviceTab !== 'games';
  modal.querySelector('#pcTabRelations').hidden = activeDeviceTab !== 'relations';
  modal.querySelector('#pcTabMusic').hidden = activeDeviceTab !== 'music';
  modal.querySelector('#pcTabMemo').hidden = activeDeviceTab !== 'memo';

  if (activeDeviceTab === 'desktop') renderDesktopTab();
  else if (activeDeviceTab === 'messenger') renderMessengerTab();
  else if (activeDeviceTab === 'games') renderGamesTab();
  else if (activeDeviceTab === 'relations') renderRelationsTab();
  else if (activeDeviceTab === 'music') renderMusicTab();
  else renderMemoTab();
}

function generateLocalInstantReply(targetName, userText) {
  const partner = targetName || 'Claude娘';
  if (/遊戲|玩|比試/.test(userText)) {
    return `${partner}：「喔？想玩終端機裡的小遊戲嗎？去『迷你遊樂場』開一局吧，我在旁邊看著你的成績。」`;
  }
  if (/夜|讀書|書|星/.test(userText)) {
    return `${partner}：「書桌那盞小燈我替你留著呢。等會回到主舞台對話時，我可以接著聊你剛剛傳來的這件事。」`;
  }
  return `${partner}：「收到訊息了～（「${userText.slice(0, 24)}」）我已經記在心裡，下回合故事見喔。」`;
}

function renderMessengerTab() {
  const host = document.getElementById('pcTabMessenger');
  if (!host) return;
  const st = deviceStore.read();
  const partners = getActivePartnersFromPage();
  const mainName = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  const contacts = [mainName, ...partners];

  host.innerHTML = `
    <div class="pc-msg-layout">
      <aside class="pc-msg-contacts">
        <div class="pc-sec-title">線上夥伴（點擊選對象）</div>
        <div id="pcContactList" class="pc-contact-list"></div>
        <p class="pc-tiny-note">啟用更多角色卡後，夥伴名單會自動出現在此訊息機中。</p>
      </aside>
      <div class="pc-msg-main">
        <div id="pcMsgThread" class="pc-msg-thread"></div>
        <div class="pc-msg-quick">
          <button type="button" data-q="現在書庫這邊的氣氛如何？">問問近況</button>
          <button type="button" data-q="等一下一起在終端上比一局星芒接接樂吧！">約玩小遊戲</button>
          <button type="button" data-q="我整理了一些關於書庫秘密的筆記想給你看。">分享探索線索</button>
        </div>
        <form id="pcMsgForm" class="pc-msg-form">
          <input id="pcMsgInput" type="text" maxlength="160" placeholder="傳送即時訊息（將同步帶入下回合 AI 劇情互動）">
          <button type="submit" class="pc-btn is-primary">傳送</button>
        </form>
        <div id="pcMsgSyncStatus" class="pc-sync-status">
          ${st.pendingChatHint ? `📌 下回合將帶入劇情：「${st.pendingChatHint}」` : '訊息可選擇連動下一回合主線對話。'}
        </div>
      </div>
    </div>
  `;

  let selectedContact = contacts[0];
  const listEl = host.querySelector('#pcContactList');
  const renderContacts = () => {
    listEl.innerHTML = '';
    contacts.forEach((name) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-contact-btn' + (name === selectedContact ? ' is-active' : '');
      btn.innerHTML = `<span class="pc-online-dot"></span><span>${name}</span>`;
      btn.onclick = () => {
        selectedContact = name;
        renderContacts();
      };
      listEl.appendChild(btn);
    });
  };
  renderContacts();

  const threadEl = host.querySelector('#pcMsgThread');
  const renderThread = () => {
    const cur = deviceStore.read();
    threadEl.innerHTML = '';
    for (const msg of cur.messages) {
      const row = document.createElement('div');
      row.className = 'pc-bubble ' + (msg.fromPlayer ? 'is-me' : 'is-her');
      row.innerHTML = `<small>${msg.sender}</small><p></p>`;
      row.querySelector('p').textContent = msg.text;
      threadEl.appendChild(row);
    }
    threadEl.scrollTop = threadEl.scrollHeight;
  };
  renderThread();

  const sendMessageText = (text) => {
    const clean = String(text || '').trim().slice(0, 160);
    if (!clean) return;
    const reply = generateLocalInstantReply(selectedContact, clean);
    deviceStore.patch((s) => {
      s.messages.push({ sender: '你', fromPlayer: true, text: clean, ts: Date.now() });
      s.messages.push({ sender: selectedContact, fromPlayer: false, text: reply.replace(/^[^：]+：「|」$/g, ''), ts: Date.now() + 1 });
      s.pendingChatHint = `玩家透過書庫訊息機對 ${selectedContact} 說：「${clean}」`;
      return s;
    });
    renderThread();
    const syncEl = host.querySelector('#pcMsgSyncStatus');
    if (syncEl) syncEl.textContent = `📌 已排程！下回合對話將自然接續：「${clean}」`;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pc-device:activity', {
        detail: {
          kind: 'messenger',
          partner: selectedContact,
          title: `訊息機對 ${selectedContact} 傳訊`,
          summary: `透過書桌訊息機傳送「${clean}」給 ${selectedContact}`,
        },
      }));
    }
  };

  host.querySelectorAll('.pc-msg-quick button').forEach((b) => {
    b.onclick = () => sendMessageText(b.dataset.q);
  });
  host.querySelector('#pcMsgForm').onsubmit = (e) => {
    e.preventDefault();
    const inp = host.querySelector('#pcMsgInput');
    const val = inp.value;
    inp.value = '';
    sendMessageText(val);
  };
}

function renderGamesTab() {
  const host = document.getElementById('pcTabGames');
  if (!host) return;
  stopCatcherLoop();
  const qwenGo = isQwenBoardMode();

  host.innerHTML = `
    <div class="pc-games-nav">
      <button type="button" class="pc-game-pick${activeGameId === 'catcher' ? ' is-active' : ''}" data-gid="catcher">✨ 星芒接接樂</button>
      <button type="button" class="pc-game-pick${activeGameId === 'memory' ? ' is-active' : ''}" data-gid="memory">🃏 魔導書記憶配對</button>
      <button type="button" class="pc-game-pick${activeGameId === 'puzzle' ? ' is-active' : ''}" data-gid="puzzle">🧩 典藏畫作 3×3 拼圖</button>
      <button type="button" class="pc-game-pick${activeGameId === 'chess' ? ' is-active' : ''}" data-gid="chess">${qwenGo ? '⚫ 青花圍棋手談' : '♟ 西洋棋對弈'}</button>
    </div>
    <div id="pcGameStage" class="pc-game-stage"></div>
  `;
  host.querySelectorAll('.pc-game-pick').forEach((b) => {
    b.onclick = () => {
      activeGameId = b.dataset.gid;
      renderGamesTab();
    };
  });

  const stage = host.querySelector('#pcGameStage');
  if (activeGameId === 'catcher') mountCatcherGame(stage);
  else if (activeGameId === 'memory') mountMemoryGame(stage);
  else if (activeGameId === 'puzzle') mountSlidePuzzleGame(stage);
  else if (qwenGo) mountGoGame(stage);
  else mountChessGame(stage);
}

function recordGameCompletion(gameName, scoreText, badgeId) {
  deviceStore.unlockBadge('first_play');
  if (badgeId) deviceStore.unlockBadge(badgeId);
  const partners = getActivePartnersFromPage();
  const reaction = buildCharacterReaction({ gameName, scoreText, partnerNames: partners });
  if (typeof window !== 'undefined') {
    const isChess = /西洋棋|圍棋/.test(String(gameName || '')) || badgeId === 'chess_victor';
    window.dispatchEvent(new CustomEvent('pc-device:activity', {
      detail: {
        kind: isChess ? 'chess' : 'minigame',
        partner: partners[0] || 'Claude娘',
        won: badgeId === 'chess_victor' || /獲勝|將死戰勝|通關/.test(String(scoreText || '')),
        title: gameName,
        summary: `在書桌小遊戲《${gameName}》取得「${scoreText}」`,
      },
    }));
  }
  return { partners, reaction };
}

function renderGameResultBanner(targetEl, gameName, scoreText, badgeId) {
  const { reaction } = recordGameCompletion(gameName, scoreText, badgeId);
  const box = document.createElement('div');
  box.className = 'pc-game-result';
  box.innerHTML = `
    <p class="pc-result-reaction"></p>
    <div class="pc-result-actions">
      <button type="button" class="pc-btn is-primary pc-sync-game-btn">✨ 寫入下回合劇情互動</button>
      <span class="pc-sync-done" hidden>已記錄！下一回合對話角色會提起這局結果。</span>
    </div>
  `;
  box.querySelector('.pc-result-reaction').textContent = reaction;
  box.querySelector('.pc-sync-game-btn').onclick = (e) => {
    deviceStore.patch((s) => {
      s.pendingGameHint = `一起遊玩了書庫電子終端的《${gameName}》，成果為「${scoreText}」。`;
      return s;
    });
    e.currentTarget.hidden = true;
    box.querySelector('.pc-sync-done').hidden = false;
  };
  targetEl.appendChild(box);
}

function mountCatcherGame(stage) {
  const best = deviceStore.read().scores.catcherBest || 0;
  stage.innerHTML = `
    <div class="pc-arcade-hud">
      <span>分數：<b id="pcCatchScore">0</b></span>
      <span>連擊：<b id="pcCatchCombo">0</b></span>
      <span>生命：<b id="pcCatchHearts">♥♥♥</b></span>
      <span>剩餘：<b id="pcCatchTime">30s</b></span>
      <span>最高紀錄：<b id="pcCatchBest">${best}</b></span>
      <button id="pcCatchStartBtn" type="button" class="pc-btn is-primary">▶ 開始遊戲</button>
    </div>
    <canvas id="pcCatchCanvas" width="540" height="270" class="pc-catch-canvas"></canvas>
    <p class="pc-tiny-note">PC 操控：移動滑鼠或使用鍵盤 <b>← / →</b>、<b>A / D</b> 接住 ✨星芒(+10) 與 🪶羽毛(+25)，閃開 💧墨水！</p>
    <div id="pcCatchResultHost"></div>
  `;

  const canvas = stage.querySelector('#pcCatchCanvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = stage.querySelector('#pcCatchScore');
  const comboEl = stage.querySelector('#pcCatchCombo');
  const heartsEl = stage.querySelector('#pcCatchHearts');
  const timeEl = stage.querySelector('#pcCatchTime');
  const bestEl = stage.querySelector('#pcCatchBest');
  const startBtn = stage.querySelector('#pcCatchStartBtn');
  const resultHost = stage.querySelector('#pcCatchResultHost');

  const W = canvas.width;
  const H = canvas.height;
  let paddleX = W / 2;
  const paddleW = 74;
  let keys = { left: false, right: false };
  let items = [];
  let score = 0;
  let combo = 0;
  let hearts = 3;
  let timeLeft = 30;
  let playing = false;
  let lastTs = 0;
  let spawnAccum = 0;

  const drawIdle = () => {
    ctx.clearRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#140f1c');
    grad.addColorStop(1, '#261a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(233,193,104,0.85)';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('按上方「▶ 開始遊戲」挑戰 30 秒接星芒！', W / 2, H / 2);
  };
  drawIdle();

  const onKey = (down) => (e) => {
    if (!playing) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = down;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = down;
  };
  const onKeyDown = onKey(true);
  const onKeyUp = onKey(false);
  const cleanupCatcherKeys = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
  catcherKeyCleanup = cleanupCatcherKeys;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  canvas.addEventListener('mousemove', (e) => {
    if (!playing) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    paddleX = Math.max(paddleW / 2, Math.min(W - paddleW / 2, x));
  });

  const finishGame = () => {
    playing = false;
    stopCatcherLoop();
    startBtn.disabled = false;
    startBtn.textContent = '↻ 再玩一局';
    const curBest = deviceStore.read().scores.catcherBest || 0;
    if (score > curBest) {
      deviceStore.patch((s) => { s.scores.catcherBest = score; return s; });
      bestEl.textContent = String(score);
    }
    resultHost.innerHTML = '';
    renderGameResultBanner(resultHost, '星芒接接樂', `${score} 分`, score >= 120 ? 'star_catcher' : '');
  };

  const loop = (ts) => {
    if (!playing || !document.body.contains(canvas)) {
      stopCatcherLoop();
      return;
    }
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    timeLeft = Math.max(0, timeLeft - dt);
    timeEl.textContent = `${Math.ceil(timeLeft)}s`;

    if (keys.left) paddleX -= 360 * dt;
    if (keys.right) paddleX += 360 * dt;
    paddleX = Math.max(paddleW / 2, Math.min(W - paddleW / 2, paddleX));

    spawnAccum += dt;
    if (spawnAccum >= 0.42) {
      spawnAccum = 0;
      const roll = Math.random();
      const kind = roll < 0.2 ? 'ink' : (roll < 0.36 ? 'quill' : 'star');
      items.push({
        x: 24 + Math.random() * (W - 48),
        y: -14,
        vy: 115 + Math.random() * 85,
        kind,
      });
    }

    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#120e1b');
    bg.addColorStop(1, '#241812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 繪製玩家接盤（魔法典籍）
    ctx.fillStyle = '#D9A441';
    ctx.fillRect(paddleX - paddleW / 2, H - 24, paddleW, 11);
    ctx.fillStyle = '#FFF2D6';
    ctx.fillRect(paddleX - paddleW / 2 + 4, H - 22, paddleW - 8, 3);

    const nextItems = [];
    for (const it of items) {
      it.y += it.vy * dt;
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.kind === 'ink' ? '💧' : (it.kind === 'quill' ? '🪶' : '✨'), it.x, it.y);

      const hitY = it.y >= H - 30 && it.y <= H - 8;
      const hitX = Math.abs(it.x - paddleX) <= paddleW / 2 + 10;
      if (hitY && hitX) {
        if (it.kind === 'ink') {
          hearts -= 1;
          combo = 0;
          heartsEl.textContent = '♥'.repeat(Math.max(0, hearts)) || '—';
        } else {
          combo += 1;
          const pts = (it.kind === 'quill' ? 25 : 10) + Math.min(15, combo * 2);
          score += pts;
          scoreEl.textContent = String(score);
          comboEl.textContent = String(combo);
        }
        continue;
      }
      if (it.y < H + 20) nextItems.push(it);
    }
    items = nextItems;

    if (hearts <= 0 || timeLeft <= 0) {
      finishGame();
      return;
    }
    catcherRaf = requestAnimationFrame(loop);
  };

  startBtn.onclick = () => {
    items = [];
    score = 0;
    combo = 0;
    hearts = 3;
    timeLeft = 30;
    spawnAccum = 0;
    scoreEl.textContent = '0';
    comboEl.textContent = '0';
    heartsEl.textContent = '♥♥♥';
    timeEl.textContent = '30s';
    resultHost.innerHTML = '';
    playing = true;
    startBtn.disabled = true;
    lastTs = performance.now();
    catcherRaf = requestAnimationFrame(loop);
  };
}

function mountMemoryGame(stage) {
  const bestMoves = deviceStore.read().scores.memoryBestMoves || 0;
  let deck = createShuffledMemoryDeck();
  let flipped = [];
  let matchedPairs = 0;
  let moves = 0;
  let lock = false;

  stage.innerHTML = `
    <div class="pc-arcade-hud">
      <span>步數：<b id="pcMemMoves">0</b></span>
      <span>配對：<b id="pcMemPairs">0 / 6</b></span>
      <span>最佳步數：<b id="pcMemBest">${bestMoves || '—'}</b></span>
      <button id="pcMemResetBtn" type="button" class="pc-btn">↻ 重新洗牌</button>
    </div>
    <div id="pcMemGrid" class="pc-mem-grid"></div>
    <div id="pcMemResult"></div>
  `;

  const grid = stage.querySelector('#pcMemGrid');
  const movesEl = stage.querySelector('#pcMemMoves');
  const pairsEl = stage.querySelector('#pcMemPairs');
  const bestEl = stage.querySelector('#pcMemBest');
  const resEl = stage.querySelector('#pcMemResult');

  const renderGrid = () => {
    grid.innerHTML = '';
    deck.forEach((card, idx) => {
      const isUp = card.matched || flipped.includes(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pc-mem-card' + (isUp ? ' is-flipped' : '') + (card.matched ? ' is-matched' : '');
      btn.innerHTML = isUp
        ? `<img src="${card.img}" alt="${card.label}"><span>${card.label}</span>`
        : `<span class="pc-mem-back">✦</span>`;
      btn.onclick = () => {
        if (lock || card.matched || flipped.includes(idx)) return;
        flipped.push(idx);
        renderGrid();
        if (flipped.length === 2) {
          moves += 1;
          movesEl.textContent = String(moves);
          const [i1, i2] = flipped;
          if (deck[i1].pairId === deck[i2].pairId) {
            deck[i1].matched = true;
            deck[i2].matched = true;
            flipped = [];
            matchedPairs += 1;
            pairsEl.textContent = `${matchedPairs} / 6`;
            renderGrid();
            if (matchedPairs === 6) {
              const curBest = deviceStore.read().scores.memoryBestMoves || 0;
              if (!curBest || moves < curBest) {
                deviceStore.patch((s) => { s.scores.memoryBestMoves = moves; return s; });
                bestEl.textContent = String(moves);
              }
              resEl.innerHTML = '';
              renderGameResultBanner(resEl, '魔導書記憶配對', `${moves} 步全數配對完成`, moves <= 10 ? 'memory_master' : '');
            }
          } else {
            lock = true;
            setTimeout(() => {
              flipped = [];
              lock = false;
              renderGrid();
            }, 620);
          }
        }
      };
      grid.appendChild(btn);
    });
  };

  stage.querySelector('#pcMemResetBtn').onclick = () => {
    deck = createShuffledMemoryDeck();
    flipped = [];
    matchedPairs = 0;
    moves = 0;
    lock = false;
    movesEl.textContent = '0';
    pairsEl.textContent = '0 / 6';
    resEl.innerHTML = '';
    renderGrid();
  };

  renderGrid();
}

function mountSlidePuzzleGame(stage) {
  const bestMoves = deviceStore.read().scores.puzzleBestMoves || 0;
  let tiles = createSolvableSlidePuzzle();
  let moves = 0;
  let solved = false;

  stage.innerHTML = `
    <div class="pc-arcade-hud">
      <span>步數：<b id="pcPuzMoves">0</b></span>
      <span>最佳步數：<b id="pcPuzBest">${bestMoves || '—'}</b></span>
      <button id="pcPuzResetBtn" type="button" class="pc-btn">↻ 打亂重排</button>
    </div>
    <div class="pc-puz-wrap">
      <div id="pcPuzGrid" class="pc-puz-grid"></div>
      <div class="pc-puz-ref">
        <img src="assets/g43-story-default.jpg" alt="目標原畫參考">
        <small>點擊空白格旁方塊滑動復原畫卷</small>
      </div>
    </div>
    <div id="pcPuzResult"></div>
  `;

  const grid = stage.querySelector('#pcPuzGrid');
  const movesEl = stage.querySelector('#pcPuzMoves');
  const bestEl = stage.querySelector('#pcPuzBest');
  const resEl = stage.querySelector('#pcPuzResult');

  const isSolved = () => tiles.every((v, i) => v === (i === 8 ? 0 : i + 1));

  const renderPuzzle = () => {
    grid.innerHTML = '';
    const blankIdx = tiles.indexOf(0);
    const bRow = Math.floor(blankIdx / 3);
    const bCol = blankIdx % 3;

    tiles.forEach((tileVal, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (tileVal === 0) {
        btn.className = 'pc-puz-tile is-blank';
        btn.disabled = true;
      } else {
        const origIdx = tileVal - 1;
        const oRow = Math.floor(origIdx / 3);
        const oCol = origIdx % 3;
        btn.className = 'pc-puz-tile';
        btn.style.backgroundImage = 'url("assets/g43-story-default.jpg")';
        btn.style.backgroundSize = '300% 300%';
        btn.style.backgroundPosition = `${oCol * 50}% ${oRow * 50}%`;
        btn.innerHTML = `<span>${tileVal}</span>`;
        btn.onclick = () => {
          if (solved) return;
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          if (Math.abs(r - bRow) + Math.abs(c - bCol) !== 1) return;
          [tiles[blankIdx], tiles[idx]] = [tiles[idx], tiles[blankIdx]];
          moves += 1;
          movesEl.textContent = String(moves);
          if (isSolved()) {
            solved = true;
            const curBest = deviceStore.read().scores.puzzleBestMoves || 0;
            if (!curBest || moves < curBest) {
              deviceStore.patch((s) => { s.scores.puzzleBestMoves = moves; return s; });
              bestEl.textContent = String(moves);
            }
            resEl.innerHTML = '';
            renderGameResultBanner(resEl, '典藏畫作 3×3 拼圖', `${moves} 步成功修復畫卷`, 'puzzle_restorer');
          }
          renderPuzzle();
        };
      }
      grid.appendChild(btn);
    });
  };

  stage.querySelector('#pcPuzResetBtn').onclick = () => {
    tiles = createSolvableSlidePuzzle();
    moves = 0;
    solved = false;
    movesEl.textContent = '0';
    resEl.innerHTML = '';
    renderPuzzle();
  };

  renderPuzzle();
}

function mountChessGame(stage) {
  let state = createInitialChessState();
  let stateStack = [];
  let selected = null;
  let legalForSelected = [];
  let difficulty = 'normal';
  let aiThinking = false;
  let bannerShownForMove = -1;

  const mainPartner = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  const activePartners = getActivePartnersFromPage();
  const opponentName = activePartners[0] || mainPartner;
  const chessWins = deviceStore.read().scores.chessWins || 0;

  stage.innerHTML = `
    <div class="pc-arcade-hud pc-chess-hud">
      <span>棋手：<b>白方（你）</b> vs <b>黑方（${opponentName}）</b></span>
      <span>勝場：<b id="pcChessWins">${chessWins}</b></span>
      <span id="pcChessStatusBadge" class="pc-chess-status-pill">輪到白方</span>
      <label class="pc-chess-diff-label">
        難度
        <select id="pcChessDiff" class="pc-select">
          <option value="easy">入門（淺層）</option>
          <option value="normal" selected>標準（深度 2）</option>
          <option value="hard">進階（深度 3）</option>
        </select>
      </label>
      <button id="pcChessUndoBtn" type="button" class="pc-btn">↶ 悔棋</button>
      <button id="pcChessResetBtn" type="button" class="pc-btn">↻ 重新開局</button>
    </div>
    <div class="pc-chess-wrap">
      <div class="pc-chess-board-shell">
        <div id="pcChessBoard" class="pc-chess-board" role="grid" aria-label="西洋棋對弈棋盤"></div>
      </div>
      <aside class="pc-chess-side">
        <div class="pc-chess-commentary" id="pcChessComment">
          ${mainPartner}：「我來擔任紀錄員，請先走第一步吧✨ 點選白棋即可看到合法走位。」
        </div>
        <div class="pc-chess-captured">
          <div><small>我方吃子</small><div id="pcChessCapW" class="pc-chess-cap-row">—</div></div>
          <div><small>對手吃子</small><div id="pcChessCapB" class="pc-chess-cap-row">—</div></div>
        </div>
        <div class="pc-chess-log-wrap">
          <div class="pc-sec-title">對局棋譜（代數記譜）</div>
          <div id="pcChessMoves" class="pc-chess-moves">尚未開子</div>
        </div>
        <div id="pcChessResult"></div>
      </aside>
    </div>
  `;

  const boardEl = stage.querySelector('#pcChessBoard');
  const statusBadge = stage.querySelector('#pcChessStatusBadge');
  const commentEl = stage.querySelector('#pcChessComment');
  const capWEl = stage.querySelector('#pcChessCapW');
  const capBEl = stage.querySelector('#pcChessCapB');
  const movesEl = stage.querySelector('#pcChessMoves');
  const resultEl = stage.querySelector('#pcChessResult');
  const undoBtn = stage.querySelector('#pcChessUndoBtn');
  const winsEl = stage.querySelector('#pcChessWins');

  const updateCommentary = (status, lastMoveEntry) => {
    if (status === 'checkmate') {
      const playerWon = state.turn === 'b';
      commentEl.textContent = playerWon
        ? `${opponentName}：「將死……這手佈局太犀利了，我甘拜下風。」`
        : `${opponentName}：「將死！這盤書庫棋局是我先拿下囉。」`;
      return;
    }
    if (status === 'stalemate' || status === 'draw_material') {
      commentEl.textContent = `${mainPartner}：「無子可動／子力不足，這場聰慧的交鋒以和局收場。」`;
      return;
    }
    if (status === 'check') {
      commentEl.textContent = state.turn === 'w'
        ? `${opponentName}：「小心囉，我正將軍看著你的國王呢。」`
        : `${mainPartner}：「漂亮！直接給予對方國王威脅了！」`;
      return;
    }
    if (lastMoveEntry?.castling) {
      commentEl.textContent = `${mainPartner}：「王車易位順利落成，陣型一下子安穩多了。」`;
      return;
    }
    if (lastMoveEntry?.capturedPiece) {
      commentEl.textContent = lastMoveEntry.piece[0] === 'w'
        ? `${mainPartner}：「俐落的兌子 (${lastMoveEntry.san})，氣勢站起來了！」`
        : `${opponentName}：「這枚棋子我就先收下囉 (${lastMoveEntry.san})。」`;
      return;
    }
    if (aiThinking) {
      commentEl.textContent = `${opponentName} 正在思考回擊路線…`;
    } else {
      commentEl.textContent = state.turn === 'w'
        ? `${mainPartner}：「第 ${state.fullMoveNumber} 回合，輪到你執白行棋。」`
        : `${opponentName}：「輪到我了……」`;
    }
  };

  const renderChess = () => {
    const status = getGameStatus(state);
    const isGameOver = status === 'checkmate' || status === 'stalemate' || status === 'draw_material';
    const checkKing = status === 'check' || status === 'checkmate' ? `${state.turn}K` : '';

    if (status === 'checkmate') {
      statusBadge.textContent = state.turn === 'b' ? '將死・你勝出' : '將死・AI 勝出';
      statusBadge.className = 'pc-chess-status-pill is-end';
    } else if (status === 'stalemate' || status === 'draw_material') {
      statusBadge.textContent = status === 'draw_material' ? '子力不足・和局' : '逼和・和局';
      statusBadge.className = 'pc-chess-status-pill is-end';
    } else if (status === 'check') {
      statusBadge.textContent = state.turn === 'w' ? '白王被將軍' : '黑王被將軍';
      statusBadge.className = 'pc-chess-status-pill is-check';
    } else if (aiThinking) {
      statusBadge.textContent = `${opponentName} 思考中…`;
      statusBadge.className = 'pc-chess-status-pill';
    } else {
      statusBadge.textContent = state.turn === 'w' ? '輪到白方' : '輪到黑方';
      statusBadge.className = 'pc-chess-status-pill';
    }

    undoBtn.disabled = aiThinking || stateStack.length < 2;

    const legalTargets = new Map();
    for (const mv of legalForSelected) {
      legalTargets.set(`${mv.to.r},${mv.to.c}`, mv);
    }

    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const alg = sqToAlgebraic(r, c);
        const piece = state.board[r][c];
        const isDark = (r + c) % 2 === 1;
        const targetMove = legalTargets.get(`${r},${c}`);
        const isSel = selected && selected.r === r && selected.c === c;
        const isLastFrom = state.lastMove && state.lastMove.from.r === r && state.lastMove.from.c === c;
        const isLastTo = state.lastMove && state.lastMove.to.r === r && state.lastMove.to.c === c;
        const isCheckedKing = Boolean(checkKing && piece === checkKing);

        const sqBtn = document.createElement('button');
        sqBtn.type = 'button';
        sqBtn.dataset.r = String(r);
        sqBtn.dataset.c = String(c);
        sqBtn.dataset.alg = alg;
        sqBtn.setAttribute('aria-label', `${alg}${piece ? ` ${piece}` : ''}`);
        sqBtn.className = [
          'pc-chess-sq',
          isDark ? 'is-dark' : 'is-light',
          isSel ? 'is-selected' : '',
          isLastFrom || isLastTo ? 'is-last' : '',
          isCheckedKing ? 'is-check' : '',
          targetMove ? (piece || targetMove.enPassant ? 'is-legal-capture' : 'is-legal') : '',
        ].filter(Boolean).join(' ');

        if (r === 7) {
          const fLbl = document.createElement('span');
          fLbl.className = 'pc-chess-coord pc-coord-file';
          fLbl.textContent = alg[0];
          sqBtn.appendChild(fLbl);
        }
        if (c === 0) {
          const rLbl = document.createElement('span');
          rLbl.className = 'pc-chess-coord pc-coord-rank';
          rLbl.textContent = alg[1];
          sqBtn.appendChild(rLbl);
        }

        if (piece) {
          const glyph = document.createElement('span');
          glyph.className = `pc-chess-piece ${piece[0] === 'w' ? 'is-w' : 'is-b'}`;
          glyph.textContent = PIECE_GLYPHS[piece] || piece;
          sqBtn.appendChild(glyph);
        }

        sqBtn.onclick = () => {
          if (aiThinking || isGameOver || state.turn !== 'w') return;

          if (targetMove) {
            stateStack.push(state);
            state = applyMove(state, targetMove);
            selected = null;
            legalForSelected = [];
            const afterPlayerStatus = getGameStatus(state);
            if (afterPlayerStatus === 'checkmate' || afterPlayerStatus === 'stalemate' || afterPlayerStatus === 'draw_material') {
              renderChess();
              return;
            }
            aiThinking = true;
            renderChess();
            chessAiTimer = setTimeout(() => {
              chessAiTimer = 0;
              if (!document.getElementById('pcChessBoard')) return;
              const aiMove = chooseAiMove(state, difficulty);
              if (aiMove) {
                stateStack.push(state);
                state = applyMove(state, aiMove);
              }
              aiThinking = false;
              renderChess();
            }, 240);
            return;
          }

          if (piece && piece[0] === 'w') {
            if (isSel) {
              selected = null;
              legalForSelected = [];
            } else {
              selected = { r, c };
              legalForSelected = getLegalMoves(state, r, c);
            }
            renderChess();
          } else {
            selected = null;
            legalForSelected = [];
            renderChess();
          }
        };

        boardEl.appendChild(sqBtn);
      }
    }

    capWEl.textContent = state.captured.w.length
      ? state.captured.w.map((p) => PIECE_GLYPHS[p] || p).join(' ')
      : '—';
    capBEl.textContent = state.captured.b.length
      ? state.captured.b.map((p) => PIECE_GLYPHS[p] || p).join(' ')
      : '—';

    if (state.moveHistory.length === 0) {
      movesEl.textContent = '尚未開子';
    } else {
      const pairs = [];
      for (let i = 0; i < state.moveHistory.length; i += 2) {
        const n = Math.floor(i / 2) + 1;
        const wSan = state.moveHistory[i]?.san || '';
        const bSan = state.moveHistory[i + 1]?.san || '';
        pairs.push(`${n}. ${wSan}${bSan ? `  ${bSan}` : ''}`);
      }
      movesEl.innerHTML = pairs.map((line) => `<div class="pc-chess-move-row">${line}</div>`).join('');
      movesEl.scrollTop = movesEl.scrollHeight;
    }

    const lastEntry = state.moveHistory[state.moveHistory.length - 1] || null;
    updateCommentary(status, lastEntry);

    if (isGameOver && bannerShownForMove !== state.moveHistory.length) {
      bannerShownForMove = state.moveHistory.length;
      resultEl.innerHTML = '';
      if (status === 'checkmate' && state.turn === 'b') {
        deviceStore.patch((s) => {
          s.scores.chessWins = (s.scores.chessWins || 0) + 1;
          return s;
        });
        winsEl.textContent = String(deviceStore.read().scores.chessWins || 0);
        renderGameResultBanner(
          resultEl,
          '西洋棋對弈',
          `第 ${state.fullMoveNumber} 回合將死戰勝 ${opponentName}`,
          'chess_victor',
        );
      } else {
        const drawOrLossText = status === 'checkmate'
          ? `第 ${state.fullMoveNumber} 回合惜敗給 ${opponentName}`
          : `${status === 'draw_material' ? '子力不足' : '逼和'}・以和局收場`;
        renderGameResultBanner(resultEl, '西洋棋對弈', drawOrLossText, '');
      }
    } else if (!isGameOver) {
      resultEl.innerHTML = '';
    }
  };

  stage.querySelector('#pcChessDiff').onchange = (e) => {
    difficulty = e.target.value || 'normal';
  };

  undoBtn.onclick = () => {
    if (aiThinking || stateStack.length < 2) return;
    stateStack.pop();
    state = stateStack.pop();
    selected = null;
    legalForSelected = [];
    bannerShownForMove = -1;
    renderChess();
  };

  stage.querySelector('#pcChessResetBtn').onclick = () => {
    stopCatcherLoop();
    aiThinking = false;
    state = createInitialChessState();
    stateStack = [];
    selected = null;
    legalForSelected = [];
    bannerShownForMove = -1;
    renderChess();
  };

  renderChess();
}

/** 千問娘專屬：青花九路圍棋手談（黑先白後、提子、打劫、虛手、中國數子法含貼目 5.5、三階 AI） */
function mountGoGame(stage) {
  let state = createInitialGoState(GO_BOARD_SIZE);
  let stateStack = [];
  let difficulty = 'normal';
  let aiThinking = false;
  let bannerShown = false;

  const opponentName = getActiveHeroineNameFromDom() || '千問娘';
  const goWins = deviceStore.read().scores.goWins || 0;
  const starSet = new Set(GO_STAR_POINTS.map(([r, c]) => `${r},${c}`));

  stage.innerHTML = `
    <div class="pc-arcade-hud pc-chess-hud pc-go-hud">
      <span>手談：<b>黑子（你・先手）</b> vs <b>白子（${opponentName}・貼 5.5 目）</b></span>
      <span>勝場：<b id="pcGoWins">${goWins}</b></span>
      <span id="pcGoStatusBadge" class="pc-chess-status-pill">輪到黑方落子</span>
      <label class="pc-chess-diff-label">
        棋力
        <select id="pcGoDiff" class="pc-select">
          <option value="easy">入門（隨和手談）</option>
          <option value="normal" selected>標準（青花實戰）</option>
          <option value="hard">進階（二層算路）</option>
        </select>
      </label>
      <button id="pcGoPassBtn" type="button" class="pc-btn">🪭 虛手</button>
      <button id="pcGoUndoBtn" type="button" class="pc-btn">↶ 悔棋</button>
      <button id="pcGoResignBtn" type="button" class="pc-btn">🏳 認輸</button>
      <button id="pcGoResetBtn" type="button" class="pc-btn">↻ 重新開局</button>
    </div>
    <div class="pc-chess-wrap pc-go-wrap">
      <div class="pc-go-board-shell">
        <div id="pcGoBoard" class="pc-go-board" role="grid" aria-label="九路圍棋手談棋盤"></div>
      </div>
      <aside class="pc-chess-side">
        <div class="pc-chess-commentary" id="pcGoComment">
          ${opponentName}：「青花摺扇一展，茶已備好——九路手談，請君執黑先行落子吧。」
        </div>
        <div class="pc-chess-captured">
          <div><small>黑方提子</small><div id="pcGoCapB" class="pc-chess-cap-row">0 子</div></div>
          <div><small>白方提子</small><div id="pcGoCapW" class="pc-chess-cap-row">0 子</div></div>
        </div>
        <div class="pc-go-score-bar" id="pcGoScoreBar"></div>
        <div class="pc-chess-log-wrap">
          <div class="pc-sec-title">手談棋譜（九路座標）</div>
          <div id="pcGoMoves" class="pc-chess-moves">尚未落子</div>
        </div>
        <div id="pcGoResult"></div>
      </aside>
    </div>
  `;

  const boardEl = stage.querySelector('#pcGoBoard');
  const statusBadge = stage.querySelector('#pcGoStatusBadge');
  const commentEl = stage.querySelector('#pcGoComment');
  const capBEl = stage.querySelector('#pcGoCapB');
  const capWEl = stage.querySelector('#pcGoCapW');
  const scoreBarEl = stage.querySelector('#pcGoScoreBar');
  const movesEl = stage.querySelector('#pcGoMoves');
  const resultEl = stage.querySelector('#pcGoResult');
  const passBtn = stage.querySelector('#pcGoPassBtn');
  const undoBtn = stage.querySelector('#pcGoUndoBtn');
  const resignBtn = stage.querySelector('#pcGoResignBtn');
  const winsEl = stage.querySelector('#pcGoWins');

  const updateGoCommentary = (ended, sc) => {
    const last = state.lastMove;
    if (ended) {
      if (state.resigned === 'b') {
        commentEl.textContent = `${opponentName}：「承讓了，這盤棋收官前便見分曉。喝口清茶，待會再復盤一局？」`;
      } else if (sc.winner === 'b') {
        commentEl.textContent = `${opponentName}：「（輕合青花摺扇微笑）黑方勝 ${sc.margin} 目——算路俐落周全，我輸得心服口服呢。」`;
      } else {
        commentEl.textContent = `${opponentName}：「（扇面輕搖）數子完畢，白方含貼目勝 ${sc.margin} 目。這幾處實地我就笑納囉。」`;
      }
      return;
    }
    if (aiThinking) {
      commentEl.textContent = `${opponentName} 輕搖青花摺扇，細看九路氣勢…`;
      return;
    }
    if (last?.pass) {
      commentEl.textContent = last.color === 'w'
        ? `${opponentName}：「此處我便虛手停著了；若你也覺得盤面已定，點『虛手』就能收官點目喔。」`
        : `${opponentName}：「喔？你先虛手了，讓我看看還剩哪裡可收官。」`;
      return;
    }
    if (last?.capturedCount > 0) {
      commentEl.textContent = last.color === 'b'
        ? `${opponentName}：「哎呀，一舉提掉我 ${last.capturedCount} 子（${last.coord}），好犀利的手筋！」`
        : `${opponentName}：「（摺扇輕點棋笥）這 ${last.capturedCount} 枚黑子我就順手提走囉（${last.coord}）。」`;
      return;
    }
    if (last) {
      commentEl.textContent = `${opponentName}：「第 ${state.moveHistory.length} 手落於 ${last.coord}，輪到你執黑行棋。」`;
    } else {
      commentEl.textContent = `${opponentName}：「青花摺扇一展，茶已備好——九路手談，請君執黑先行落子吧。」`;
    }
  };

  const triggerAiTurn = () => {
    if (getGoStatus(state) !== 'playing' || state.turn !== 'w') return;
    aiThinking = true;
    renderGo();
    chessAiTimer = setTimeout(() => {
      chessAiTimer = 0;
      if (!document.getElementById('pcGoBoard')) return;
      const aiChoice = chooseGoAiMove(state, difficulty);
      stateStack.push(state);
      if (aiChoice.pass) {
        state = applyGoPass(state);
      } else {
        const next = applyGoMove(state, aiChoice.r, aiChoice.c);
        state = next || applyGoPass(state);
      }
      aiThinking = false;
      renderGo();
    }, 260);
  };

  const renderGo = () => {
    const ended = getGoStatus(state) === 'ended';
    const sc = scoreGoBoard(state);

    if (ended) {
      if (state.resigned === 'b') {
        statusBadge.textContent = `中盤認輸・${opponentName}勝`;
      } else {
        statusBadge.textContent = sc.winner === 'b'
          ? `終局・黑勝 ${sc.margin} 目`
          : `終局・白勝 ${sc.margin} 目`;
      }
      statusBadge.className = 'pc-chess-status-pill is-end';
    } else if (aiThinking) {
      statusBadge.textContent = `${opponentName} 算路中…`;
      statusBadge.className = 'pc-chess-status-pill';
    } else {
      statusBadge.textContent = state.turn === 'b' ? '輪到黑方落子' : '輪到白方落子';
      statusBadge.className = 'pc-chess-status-pill';
    }

    passBtn.disabled = aiThinking || ended || state.turn !== 'b';
    resignBtn.disabled = aiThinking || ended;
    undoBtn.disabled = aiThinking || stateStack.length < 2;

    boardEl.innerHTML = '';
    for (let r = 0; r < state.size; r += 1) {
      for (let c = 0; c < state.size; c += 1) {
        const cell = state.board[r][c];
        const coord = goCoordLabel(r, c, state.size);
        const isLast = Boolean(state.lastMove && !state.lastMove.pass && state.lastMove.r === r && state.lastMove.c === c);
        const isKo = Boolean(state.koPoint && state.koPoint.r === r && state.koPoint.c === c);
        const canPlace = !ended && !aiThinking && state.turn === 'b' && cell === null && isLegalGoMove(state, r, c);
        const terr = ended ? sc.territoryMap[r][c] : null;

        const pt = document.createElement('button');
        pt.type = 'button';
        pt.dataset.r = String(r);
        pt.dataset.c = String(c);
        pt.dataset.coord = coord;
        pt.setAttribute('aria-label', `${coord}${cell === 'b' ? ' 黑子' : cell === 'w' ? ' 白子' : ' 空點'}`);
        pt.className = [
          'pc-go-pt',
          r === 0 ? 'edge-t' : '',
          r === state.size - 1 ? 'edge-b' : '',
          c === 0 ? 'edge-l' : '',
          c === state.size - 1 ? 'edge-r' : '',
          starSet.has(`${r},${c}`) ? 'is-star' : '',
          canPlace ? 'is-playable' : '',
          isKo ? 'is-ko' : '',
        ].filter(Boolean).join(' ');

        if (r === state.size - 1) {
          const fl = document.createElement('span');
          fl.className = 'pc-go-coord pc-go-col';
          fl.textContent = coord[0];
          pt.appendChild(fl);
        }
        if (c === 0) {
          const rl = document.createElement('span');
          rl.className = 'pc-go-coord pc-go-row';
          rl.textContent = coord.slice(1);
          pt.appendChild(rl);
        }

        if (cell) {
          const stone = document.createElement('span');
          stone.className = `pc-go-stone ${cell === 'b' ? 'is-b' : 'is-w'}${isLast ? ' is-last' : ''}`;
          pt.appendChild(stone);
        } else if (terr) {
          const mark = document.createElement('span');
          mark.className = `pc-go-terr ${terr === 'b' ? 'is-b' : 'is-w'}`;
          pt.appendChild(mark);
        }

        pt.onclick = () => {
          if (!canPlace) return;
          const next = applyGoMove(state, r, c);
          if (!next) return;
          stateStack.push(state);
          state = next;
          if (getGoStatus(state) === 'ended') {
            renderGo();
            return;
          }
          triggerAiTurn();
        };

        boardEl.appendChild(pt);
      }
    }

    capBEl.textContent = `${state.captured.b} 子`;
    capWEl.textContent = `${state.captured.w} 子`;
    scoreBarEl.innerHTML = `數子估算：<b>黑 ${sc.blackTotal}</b>（子 ${sc.blackStones}＋地 ${sc.blackTerritory}） vs <b>白 ${sc.whiteTotal}</b>（子 ${sc.whiteStones}＋地 ${sc.whiteTerritory}＋貼 ${sc.komi}）`;

    if (state.moveHistory.length === 0) {
      movesEl.textContent = '尚未落子';
    } else {
      const pairs = [];
      for (let i = 0; i < state.moveHistory.length; i += 2) {
        const n = Math.floor(i / 2) + 1;
        const b = state.moveHistory[i];
        const w = state.moveHistory[i + 1];
        const bTxt = b ? `${b.coord}${b.capturedCount ? `×${b.capturedCount}` : ''}` : '';
        const wTxt = w ? `${w.coord}${w.capturedCount ? `×${w.capturedCount}` : ''}` : '';
        pairs.push(`${n}. ●${bTxt}${wTxt ? `  ○${wTxt}` : ''}`);
      }
      movesEl.innerHTML = pairs.map((line) => `<div class="pc-chess-move-row">${line}</div>`).join('');
      movesEl.scrollTop = movesEl.scrollHeight;
    }

    updateGoCommentary(ended, sc);

    if (ended && !bannerShown) {
      bannerShown = true;
      resultEl.innerHTML = '';
      const playerWon = state.resigned !== 'b' && sc.winner === 'b';
      if (playerWon) {
        deviceStore.patch((s) => {
          s.scores.goWins = (s.scores.goWins || 0) + 1;
          return s;
        });
        winsEl.textContent = String(deviceStore.read().scores.goWins || 0);
        renderGameResultBanner(
          resultEl,
          '青花圍棋手談',
          `共 ${state.moveHistory.length} 手・執黑勝 ${opponentName} ${sc.margin} 目（獲勝）`,
          'chess_victor',
        );
      } else {
        const lossDesc = state.resigned === 'b'
          ? `第 ${state.moveHistory.length} 手中盤認輸`
          : `共 ${state.moveHistory.length} 手・惜敗 ${opponentName} ${sc.margin} 目`;
        renderGameResultBanner(resultEl, '青花圍棋手談', lossDesc, '');
      }
    } else if (!ended) {
      resultEl.innerHTML = '';
    }
  };

  stage.querySelector('#pcGoDiff').onchange = (e) => {
    difficulty = e.target.value || 'normal';
  };

  passBtn.onclick = () => {
    if (aiThinking || getGoStatus(state) !== 'playing' || state.turn !== 'b') return;
    stateStack.push(state);
    state = applyGoPass(state);
    if (getGoStatus(state) === 'ended') {
      renderGo();
      return;
    }
    triggerAiTurn();
  };

  undoBtn.onclick = () => {
    if (aiThinking || stateStack.length < 2) return;
    stateStack.pop();
    state = stateStack.pop();
    bannerShown = false;
    renderGo();
  };

  resignBtn.onclick = () => {
    if (aiThinking || getGoStatus(state) !== 'playing') return;
    state = applyGoResign(state, 'b');
    renderGo();
  };

  stage.querySelector('#pcGoResetBtn').onclick = () => {
    stopCatcherLoop();
    aiThinking = false;
    state = createInitialGoState(GO_BOARD_SIZE);
    stateStack = [];
    bannerShown = false;
    renderGo();
  };

  renderGo();
}

function renderMemoTab() {
  const host = document.getElementById('pcTabMemo');
  if (!host) return;
  const st = deviceStore.read();

  host.innerHTML = `
    <div class="pc-memo-layout">
      <div class="pc-memo-box">
        <div class="pc-sec-title">📝 書庫電子記事本</div>
        <textarea id="pcMemoTextarea" rows="5" maxlength="500" placeholder="寫下故事伏筆、人物關係筆記或想讓角色記住的祕密約定…"></textarea>
        <label class="pc-memo-check">
          <input id="pcMemoInjectCheck" type="checkbox" ${st.memoInject ? 'checked' : ''}>
          <span>於每次對話將這份備忘錄同步給 AI 參考</span>
        </label>
      </div>
      <div class="pc-badges-box">
        <div class="pc-sec-title">🏆 書庫終端解鎖成就（${st.badges.length} / ${DEVICE_BADGE_DEFS.length}）</div>
        <div class="pc-badges-grid">
          ${DEVICE_BADGE_DEFS.map((b) => {
            const ok = st.badges.includes(b.id);
            return `<div class="pc-badge-card${ok ? ' is-unlocked' : ''}">
              <span class="pc-badge-icon">${b.icon}</span>
              <div><strong>${b.title}</strong><small>${b.desc}</small></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  const ta = host.querySelector('#pcMemoTextarea');
  const ck = host.querySelector('#pcMemoInjectCheck');
  ta.value = st.memoText || '';
  ta.oninput = () => deviceStore.patch((s) => { s.memoText = ta.value; return s; });
  ck.onchange = () => deviceStore.patch((s) => { s.memoInject = Boolean(ck.checked); return s; });
}

function renderDesktopTab() {
  const host = document.getElementById('pcTabDesktop');
  if (!host) return;
  const partners = getActivePartnersFromPage();
  const st = deviceStore.read();
  const phoneOn = window.__steinsPhone?.isEnabled?.() !== false;
  const atlasNodes = window.__liveStoryAtlas?.store?.read?.()?.nodes?.length || 0;

  const qwenGo = isQwenBoardMode();
  const apps = [
    { id: 'messenger', icon: '💬', title: '角色訊息機', sub: `當前聯絡人 ${partners.length} 位`, badge: '互動' },
    qwenGo
      ? { id: 'chess', icon: '⚫', title: '青花圍棋手談', sub: `已勝 ${st.scores.goWins || 0} 局 · 九路三階 AI`, badge: '手談' }
      : { id: 'chess', icon: '♟️', title: '西洋棋對弈', sub: `已勝 ${st.scores.chessWins || 0} 局 · 三階 AI`, badge: '棋藝' },
    { id: 'games', icon: '🎮', title: '迷你遊樂場', sub: '星芒接接樂・記憶配對・拼圖', badge: '休閒' },
    { id: 'relations', icon: '📊', title: '夥伴關係儀表板', sub: '好感度・心情狀態・同台紀錄', badge: '總覽' },
    { id: 'music', icon: '🎵', title: '沉浸音樂盒', sub: '控制書庫背景配樂與環境聲', badge: '音訊' },
    { id: 'atlas', icon: '🗺️', title: 'AI 即時時間軸', sub: `已記錄 ${atlasNodes} 個實時節點`, badge: '快捷 T' },
    { id: 'memo', icon: '📝', title: '備忘與成就', sub: `已解鎖 ${st.badges.length} / ${DEVICE_BADGE_DEFS.length}`, badge: '筆記' },
    { id: 'phone', icon: '📱', title: '隨身手機', sub: phoneOn ? '簡訊／來電／傳訊待命' : '目前已關閉（點按開啟）', badge: '快捷 P' },
  ];

  host.innerHTML = `
    <div class="pc-desktop-wrap">
      <div class="pc-desktop-banner">
        <div>
          <strong>✦ 歡迎使用 CLAUDE-DESK OS 桌面工作區</strong>
          <small>目前在場夥伴：${partners.join('、')} · 遊玩紀錄、關係變化與劇情節點都會即時連動到主故事</small>
        </div>
        <button type="button" class="pc-btn is-primary" data-launch="chess">${qwenGo ? '⚫ 與千問娘手談一局' : '♟ 快速開一局西洋棋'}</button>
      </div>
      <div class="pc-desktop-grid">
        ${apps.map((app) => `
          <button type="button" class="pc-app-tile" data-launch="${app.id}">
            <span class="pc-app-icon">${app.icon}</span>
            <strong class="pc-app-name">${app.title}</strong>
            <small class="pc-app-sub">${app.sub}</small>
            <em class="pc-app-badge">${app.badge}</em>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  host.querySelectorAll('[data-launch]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.launch;
      if (target === 'chess') {
        activeGameId = 'chess';
        switchDeviceTab('games');
      } else if (target === 'atlas') {
        closeDeviceModal();
        window.__liveStoryAtlas?.open?.('graph');
      } else if (target === 'phone') {
        closeDeviceModal();
        window.__steinsPhone?.open?.('mail', true);
      } else {
        switchDeviceTab(target);
      }
    };
  });
}

function renderRelationsTab() {
  const host = document.getElementById('pcTabRelations');
  if (!host) return;
  const mainName = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  const mainAff = Number(document.getElementById('affVal')?.textContent?.trim() || 50);
  const metaMap = window.__multiCharStudio?.store?.readMeta?.() || {};
  const phoneOn = window.__steinsPhone?.isEnabled?.() !== false;
  const partners = getActivePartnersFromPage();

  const rows = [
    {
      name: mainName,
      role: '主角夥伴',
      affinity: mainAff,
      mood: document.getElementById('sceneProgress')?.textContent?.trim() || '並肩對話中',
      coScenes: '-',
      active: true,
    },
  ];
  for (const p of partners) {
    if (p === mainName) continue;
    const m = metaMap[p] || Object.values(metaMap).find((x) => x?.name === p) || {};
    rows.push({
      name: p,
      role: m.relationToClaude || '同台 AI 夥伴',
      affinity: Number.isFinite(Number(m.affinity)) ? Number(m.affinity) : 50,
      mood: (phoneOn && m.worldlineMood) ? m.worldlineMood : '平穩互動中',
      coScenes: Number(m.coScenes || 0),
      active: true,
    });
  }

  host.innerHTML = `
    <div class="pc-rel-head">
      <strong>📊 夥伴即時關係儀表板</strong>
      <button type="button" class="pc-btn" id="pcRelManageCastBtn">🎭 管理多角色卡 (C)</button>
    </div>
    <div class="pc-rel-grid">
      ${rows.map((r) => `
        <article class="pc-rel-card">
          <div class="pc-rel-top">
            <strong>${r.name}</strong>
            <span>好感 ${r.affinity}</span>
          </div>
          <small class="pc-rel-role">${r.role}</small>
          <div class="pc-rel-bar"><span style="width:${Math.max(4, Math.min(100, r.affinity))}%"></span></div>
          <div class="pc-rel-meta">
            <span>狀態：${r.mood}</span>
            ${r.coScenes !== '-' ? `<span>同台：${r.coScenes} 次</span>` : ''}
          </div>
          <div class="pc-rel-actions">
            <button type="button" class="pc-btn" data-rel-msg="${r.name}">💬 傳訊</button>
            ${phoneOn ? `<button type="button" class="pc-btn" data-rel-call="${r.name}">📞 撥號</button>` : ''}
          </div>
        </article>
      `).join('')}
    </div>
  `;

  host.querySelector('#pcRelManageCastBtn')?.addEventListener('click', () => {
    closeDeviceModal();
    window.__multiCharStudio?.open?.('cast');
  });
  host.querySelectorAll('[data-rel-msg]').forEach((b) => {
    b.onclick = () => {
      switchDeviceTab('messenger');
      setTimeout(() => {
        const contactBtn = [...document.querySelectorAll('#pcContactList .pc-contact-btn')].find((c) => c.textContent.includes(b.dataset.relMsg));
        contactBtn?.click();
      }, 20);
    };
  });
  host.querySelectorAll('[data-rel-call]').forEach((b) => {
    b.onclick = () => {
      closeDeviceModal();
      window.__steinsPhone?.dialPartner?.(b.dataset.relCall);
    };
  });
}

function renderMusicTab() {
  const host = document.getElementById('pcTabMusic');
  if (!host) return;
  const sceneName = document.getElementById('sceneProgress')?.textContent?.trim() || '書庫閱覽室';
  const jukeboxBtn = document.getElementById('vnBgmJukeboxBtn');
  const nativeStatus = document.querySelector('#vnBgmJukebox .vn-bgm-track-name, #vnBgmJukebox strong')?.textContent?.trim() || '原創圖書館配樂引擎';

  host.innerHTML = `
    <div class="pc-music-card">
      <div class="pc-music-info">
        <span class="pc-music-disc">🎵</span>
        <div>
          <strong>書庫桌面音樂盒</strong>
          <small>目前場景：${sceneName} · ${nativeStatus}</small>
        </div>
      </div>
      <p class="pc-music-hint">可直接從桌面控制主舞台的音樂盒面板與快速音訊切換；瀏覽器尚未觸發手勢前會在首次互動時自動啟動 Web Audio。</p>
      <div class="pc-music-actions">
        <button type="button" class="pc-btn is-primary" id="pcMusicToggleBoxBtn">🎶 切換舞台音樂盒面板</button>
        <button type="button" class="pc-btn" id="pcMusicMuteToggleBtn">🔊 快速靜音／取消靜音</button>
      </div>
      <div id="pcMusicActionStatus" class="pc-music-status"></div>
    </div>
  `;

  host.querySelector('#pcMusicToggleBoxBtn')?.addEventListener('click', () => {
    if (jukeboxBtn) {
      jukeboxBtn.click();
      host.querySelector('#pcMusicActionStatus').textContent = '✓ 已切換舞台左下角《圖書館沉浸音樂盒》狀態。';
    } else {
      const panel = document.getElementById('vnBgmJukebox');
      if (panel) panel.hidden = !panel.hidden;
      host.querySelector('#pcMusicActionStatus').textContent = panel ? '✓ 已切換音樂盒顯示狀態。' : '目前頁面未掛載原創音樂盒按鈕。';
    }
  });

  host.querySelector('#pcMusicMuteToggleBtn')?.addEventListener('click', () => {
    const muteInp = document.querySelector('#vnBgmJukebox input[type="checkbox"], #gmBgmMute');
    if (muteInp) {
      muteInp.click();
      host.querySelector('#pcMusicActionStatus').textContent = '✓ 已同步切換靜音狀態。';
    } else {
      const audios = [...document.querySelectorAll('audio')];
      audios.forEach((a) => { a.muted = !a.muted; });
      host.querySelector('#pcMusicActionStatus').textContent = audios.length ? '✓ 已切換網頁音軌靜音。' : '✓ 目前環境音效待命中（尚未播放外部 audio 元件）。';
    }
  });
}

function openDeviceModal(initialTab = 'desktop') {
  const modal = ensureDeviceModal();
  if (!modal) return;
  modal.hidden = false;
  switchDeviceTab(initialTab);
}

function closeDeviceModal() {
  stopCatcherLoop();
  const modal = document.getElementById('pcDeviceModal');
  if (modal) modal.hidden = true;
}

function mountDeviceTriggers() {
  if (typeof document === 'undefined') return;
  const quickBar = document.getElementById('vnQuickBar');
  if (quickBar && !quickBar.querySelector('#vnQuickDeviceBtn')) {
    const btn = document.createElement('button');
    btn.id = 'vnQuickDeviceBtn';
    btn.type = 'button';
    btn.className = 'vn-quick-btn vn-quick-pc-btn';
    btn.textContent = '終端';
    btn.title = '開啟書庫桌面系統 CLAUDE-DESK OS v3.0（G）';
    btn.onclick = (e) => {
      e.stopPropagation();
      openDeviceModal('desktop');
    };
    const hideBtn = quickBar.querySelector('#vnQuickHideUi');
    if (hideBtn) quickBar.insertBefore(btn, hideBtn);
    else quickBar.appendChild(btn);
  }

  const menuMain = document.querySelector('#gmMenuMain .game-menu-grid') || document.getElementById('gmMenuMain');
  if (menuMain && !document.getElementById('gmMenuDeviceGamesBtn')) {
    const menuBtn = document.createElement('button');
    menuBtn.id = 'gmMenuDeviceGamesBtn';
    menuBtn.type = 'button';
    menuBtn.className = 'game-menu-item';
    menuBtn.textContent = '🖥️　桌面系統・小遊戲';
    menuBtn.onclick = () => {
      document.getElementById('gameMenuCloseBtn')?.click();
      openDeviceModal('desktop');
    };
    menuMain.appendChild(menuBtn);
  }
}

function installDeviceKeys() {
  if (typeof window === 'undefined' || document.documentElement.dataset.pcDeviceKeysBound === '1') return;
  document.documentElement.dataset.pcDeviceKeysBound = '1';
  window.addEventListener(
    'keydown',
    (e) => {
      const modal = document.getElementById('pcDeviceModal');
      if (modal && !modal.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeDeviceModal();
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.stopPropagation();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = String(e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const tab = document.getElementById('tab-story');
      if (!tab || tab.hidden || !tab.classList.contains('active')) return;
      if (document.querySelector('#gameMenu:not([hidden]), #storyExitScreen:not([hidden]), #mcStudioModal:not([hidden]), #vnShortcutsModal:not([hidden]), #sgPhonePanel.is-open')) return;
      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        openDeviceModal('games');
      }
    },
    true,
  );
}

function initDeviceSystem() {
  if (typeof document === 'undefined') return;
  registerDevicePlugin();
  mountDeviceTriggers();
  installDeviceKeys();
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => {
      registerDevicePlugin();
      mountDeviceTriggers();
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDeviceSystem, { once: true });
  } else {
    initDeviceSystem();
  }
}

if (typeof window !== 'undefined') {
  window.__pcDeviceOS = {
    open: openDeviceModal,
    close: closeDeviceModal,
    switchTab: switchDeviceTab,
    store: deviceStore,
  };
}
