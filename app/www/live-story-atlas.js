/**
 * live-story-atlas.js — AI 即時劇情演化時間軸、動態分支分歧與實時里程碑
 *
 * 設計重點：
 * 1. 全程記錄真實遊戲回合（onTurn）、手機互動（phone:action-impact）與書桌裝置活動（pc-device:activity），
 *    絕不寫死任何固定劇情線或預設靜態結局。
 * 2. 支援在因果圖上點選任意過去節點，發起「AI 即時分歧（Live Fork）」，透過 onPrompt Hook
 *    引導 AI 從該時間點即時演算全新的互動走向。
 * 3. 純函式與 LiveStoryAtlasStore 不依賴 DOM，便於 Node 單元測試驗證。
 */

export const STORAGE_KEY_LIVE_ATLAS = 'claude_novel_live_story_atlas_v1';

export const DYNAMIC_MILESTONE_DEFS = Object.freeze([
  {
    id: 'first_ensemble',
    icon: '🌸',
    title: '雙星同台',
    conditionText: '首次與額外夥伴角色卡同時啟用並於回合中共演',
  },
  {
    id: 'live_fork',
    icon: '🔀',
    title: '即時分歧點',
    conditionText: '從時間軸歷史節點發起 AI 即時演算新分支',
  },
  {
    id: 'phone_ripple',
    icon: '📱',
    title: '跨端聯動',
    conditionText: '透過手機簡訊、來電或傳訊操作改寫劇情與夥伴情緒',
  },
  {
    id: 'chess_master',
    icon: '♟️',
    title: '書庫棋聖',
    conditionText: '於桌面西洋棋小遊戲取得一場勝局',
  },
  {
    id: 'deep_bond',
    icon: '💗',
    title: '默契共鳴',
    conditionText: '達成 75 以上好感度或獲得 +8 以上高幅度關係升溫',
  },
  {
    id: 'full_cast_party',
    icon: '✨',
    title: '群星齊聚',
    conditionText: '單一回合中同時啟用 2 名以上夥伴同台演出',
  },
]);

function createMemoryStorage() {
  let mem = {};
  return {
    getItem: (k) => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: (k) => { delete mem[k]; },
  };
}

function defaultStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {}
  return createMemoryStorage();
}

export function evaluateDynamicMilestones(state, latestNode = null) {
  const unlocks = { ...(state.milestones || {}) };
  const unlock = (id, reason) => {
    if (!unlocks[id]) {
      unlocks[id] = {
        unlockedAt: Date.now(),
        nodeId: latestNode?.id || state.activeNodeId || null,
        reason: String(reason || ''),
      };
    }
  };

  const castList = Array.isArray(latestNode?.activeCast) ? latestNode.activeCast : [];
  if (castList.length >= 1) unlock('first_ensemble', `夥伴 ${castList[0]} 已加入同台`);
  if (castList.length >= 2) unlock('full_cast_party', `同台人數達 ${castList.length} 名（${castList.join('、')}）`);

  if ((state.branches || []).length >= 2 || state.pendingForkDirective) {
    unlock('live_fork', state.pendingForkDirective?.anchorExcerpt || '已從實時時間軸分出新分支');
  }

  if (latestNode?.triggerType === 'phone') {
    unlock('phone_ripple', latestNode.deltaSummary || latestNode.excerpt || '手機動作引發劇情變化');
  }

  if (latestNode?.triggerType === 'desktop_app' && /chess|西洋棋/.test(`${latestNode.meta?.kind || ''} ${latestNode.excerpt || ''}`)) {
    if (latestNode.meta?.won || /將死|勝利|獲勝/.test(latestNode.excerpt || '')) {
      unlock('chess_master', latestNode.excerpt || '西洋棋對局獲勝');
    }
  }

  if (Number(latestNode?.affinity) >= 75 || Number(latestNode?.meta?.maxPositiveDelta) >= 8) {
    unlock('deep_bond', `好感 ${latestNode?.affinity ?? '--'}／正向升溫共鳴`);
  }

  state.milestones = unlocks;
  return unlocks;
}

export class LiveStoryAtlasStore {
  constructor(storage = null) {
    this.storage = storage || defaultStorage();
  }

  _defaultState() {
    return {
      version: 1,
      activeBranchId: 'main',
      activeNodeId: null,
      seq: 0,
      branchSeq: 1,
      branches: [
        {
          id: 'main',
          label: '主線實時演進',
          parentBranchId: null,
          forkFromNodeId: null,
          createdAt: 0,
        },
      ],
      nodes: [],
      milestones: {},
      pendingForkDirective: null,
    };
  }

  read() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY_LIVE_ATLAS);
      if (!raw) return this._defaultState();
      const parsed = JSON.parse(raw);
      const base = this._defaultState();
      const rawBranches = Array.isArray(parsed?.branches) ? parsed.branches : [];
      const branches = rawBranches
        .filter((b) => b && typeof b.id === 'string' && b.id)
        .map((b) => ({ ...b, label: String(b.label || b.id) }));
      const safeBranches = branches.length ? branches : base.branches;
      const rawNodes = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
      const nodes = rawNodes.filter((n) => n && typeof n.id === 'string' && n.id);
      const activeBranchId = safeBranches.some((b) => b.id === parsed?.activeBranchId) ? parsed.activeBranchId : safeBranches[0].id;
      return {
        ...base,
        ...parsed,
        activeBranchId,
        branches: safeBranches,
        nodes,
        milestones: parsed?.milestones && typeof parsed.milestones === 'object' ? parsed.milestones : {},
      };
    } catch {
      return this._defaultState();
    }
  }

  write(next) {
    try {
      this.storage.setItem(STORAGE_KEY_LIVE_ATLAS, JSON.stringify(next));
    } catch {}
    return next;
  }

  patch(fn) {
    const cur = this.read();
    const res = fn(cur) || cur;
    return this.write(res);
  }

  recordNode({
    triggerType = 'turn',
    speaker = 'Claude娘',
    sceneKey = '書庫實時場景',
    excerpt = '',
    activeCast = [],
    affinity = null,
    deltaSummary = '',
    meta = {},
  } = {}) {
    let created = null;
    const state = this.patch((s) => {
      s.seq = Number(s.seq || 0) + 1;
      const cleanExcerpt = String(excerpt || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      created = {
        id: `n_${s.seq}`,
        seq: s.seq,
        parentId: s.activeNodeId || null,
        branchId: s.activeBranchId || 'main',
        triggerType: String(triggerType || 'turn'),
        speaker: String(speaker || '系統'),
        sceneKey: String(sceneKey || '書庫'),
        excerpt: cleanExcerpt || '實時劇情推演節點',
        activeCast: Array.isArray(activeCast) ? activeCast.map(String).filter(Boolean) : [],
        affinity: Number.isFinite(Number(affinity)) ? Number(affinity) : null,
        deltaSummary: String(deltaSummary || '').trim(),
        meta: meta && typeof meta === 'object' ? meta : {},
        ts: Date.now(),
      };
      s.nodes.push(created);
      if (s.nodes.length > 120) {
        const overflow = s.nodes.length - 120;
        s.nodes = s.nodes.slice(overflow);
        if (s.pendingForkDirective && !s.nodes.some((n) => n.id === s.pendingForkDirective.anchorNodeId)) {
          s.pendingForkDirective = null;
        }
      }
      s.activeNodeId = created.id;
      evaluateDynamicMilestones(s, created);
      return s;
    });
    return { state, node: created };
  }

  forkFromNode(nodeId, userIntent = '') {
    let result = { ok: false, error: '找不到指定的時間軸節點' };
    this.patch((s) => {
      const anchor = s.nodes.find((n) => n.id === nodeId);
      if (!anchor) return s;

      s.branchSeq = Number(s.branchSeq || 1) + 1;
      const newBranch = {
        id: `branch_${s.branchSeq}`,
        label: `即時分歧 #${s.branchSeq}`,
        parentBranchId: anchor.branchId || 'main',
        forkFromNodeId: anchor.id,
        createdAt: Date.now(),
      };
      s.branches.push(newBranch);
      if (s.branches.length > 30) {
        s.branches = [s.branches[0], ...s.branches.slice(-29)];
      }
      s.activeBranchId = newBranch.id;
      s.activeNodeId = anchor.id;
      s.pendingForkDirective = {
        branchId: newBranch.id,
        branchLabel: newBranch.label,
        anchorNodeId: anchor.id,
        anchorSpeaker: anchor.speaker,
        anchorScene: anchor.sceneKey,
        anchorExcerpt: anchor.excerpt,
        userIntent: String(userIntent || '').trim().slice(0, 120),
        ts: Date.now(),
      };
      evaluateDynamicMilestones(s, anchor);
      result = {
        ok: true,
        state: s,
        branch: newBranch,
        pendingForkDirective: s.pendingForkDirective,
      };
      return s;
    });
    return result;
  }

  consumePendingFork() {
    let pending = null;
    this.patch((s) => {
      pending = s.pendingForkDirective || null;
      s.pendingForkDirective = null;
      return s;
    });
    return pending;
  }

  getBranchLineage(nodeId) {
    const s = this.read();
    const map = new Map((s.nodes || []).map((n) => [n.id, n]));
    const chain = [];
    const seen = new Set();
    let cur = map.get(nodeId);
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.unshift(cur);
      cur = cur.parentId ? map.get(cur.parentId) : null;
    }
    return chain;
  }

  clearAtlas() {
    return this.write(this._defaultState());
  }
}

/**
 * 計算 SVG 因果路線圖座標與貝茲曲線邊界資料（支援多分支平行車道）。
 * @param {object} state
 */
export function computeGraphLayout(state = {}) {
  const nodes = (Array.isArray(state?.nodes) ? state.nodes : []).filter((n) => n && typeof n.id === 'string' && n.id);
  const rawBranches = Array.isArray(state?.branches) ? state.branches : [];
  const validBranches = rawBranches
    .filter((b) => b && typeof b.id === 'string' && b.id)
    .map((b) => ({ ...b, label: String(b.label || b.id) }));
  const branches = validBranches.length
    ? validBranches
    : [{ id: 'main', label: '主線實時演進', parentBranchId: null, forkFromNodeId: null }];

  const laneByBranch = new Map();
  branches.forEach((b, idx) => laneByBranch.set(b.id, idx));

  const depthMap = new Map();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const getDepth = (node) => {
    if (!node) return 0;
    if (depthMap.has(node.id)) return depthMap.get(node.id);
    if (!node.parentId || !byId.has(node.parentId)) {
      depthMap.set(node.id, 0);
      return 0;
    }
    depthMap.set(node.id, 0); // 防環守衛
    const d = getDepth(byId.get(node.parentId)) + 1;
    depthMap.set(node.id, d);
    return d;
  };

  const colOccupancy = new Set();
  const positionedNodes = nodes.map((node) => {
    const laneIdx = laneByBranch.has(node.branchId) ? laneByBranch.get(node.branchId) : 0;
    let colIdx = getDepth(node);
    while (colOccupancy.has(`${laneIdx}:${colIdx}`)) {
      colIdx += 1;
    }
    colOccupancy.add(`${laneIdx}:${colIdx}`);

    return {
      ...node,
      laneIdx,
      colIdx,
      x: 158 + colIdx * 150,
      y: 56 + laneIdx * 78,
    };
  });

  const posById = new Map(positionedNodes.map((n) => [n.id, n]));
  const edges = [];
  for (const n of positionedNodes) {
    if (!n.parentId) continue;
    const parent = posById.get(n.parentId);
    if (!parent) continue;
    edges.push({
      fromId: parent.id,
      toId: n.id,
      x1: parent.x,
      y1: parent.y,
      x2: n.x,
      y2: n.y,
      isForkEdge: parent.branchId !== n.branchId,
      branchId: n.branchId,
    });
  }

  const maxX = positionedNodes.reduce((m, n) => Math.max(m, n.x), 340);
  const maxLane = Math.max(branches.length - 1, positionedNodes.reduce((m, n) => Math.max(m, n.laneIdx), 0));
  return {
    width: Math.max(600, maxX + 120),
    height: Math.max(190, 118 + maxLane * 78),
    lanes: branches.map((b, idx) => ({ ...b, label: String(b?.label || b?.id || `分支 ${idx + 1}`), laneIdx: idx, y: 56 + idx * 78 })),
    positionedNodes,
    edges,
  };
}

/**
 * 若存在待發起的 AI 即時分歧點，回傳注入 Prompt 的實時推演指示；否則回傳空陣列。
 * @param {object} state
 * @returns {Array<string>}
 */
export function buildLiveAtlasDirectives(state = {}) {
  const fork = state?.pendingForkDirective;
  if (!fork || !fork.anchorNodeId) return [];
  const intentLine = fork.userIntent
    ? `玩家指定分歧方向：「${fork.userIntent}」；`
    : '玩家要求從該時間點改走不同選擇；';
  return [
    `【AI 即時分支推演｜${fork.branchLabel}】劇情已從節點 ${fork.anchorNodeId}（場景：${fork.anchorScene}／發言：${fork.anchorSpeaker}／內容：「${fork.anchorExcerpt}」）現場切開新平行分支。${intentLine}請立即拋開原先固定推演方向，結合當前同台角色與即時關係，實時演算一段截然不同的全新展開與選項（嚴禁照搬舊回合對話）。`,
  ];
}

export const atlasStore = new LiveStoryAtlasStore();

let activeTab = 'graph';
let selectedNodeId = '';
let atlasAbortController = null;
let atlasMenuObserver = null;

function readActiveCastNames() {
  if (typeof document === 'undefined') return [];
  const mainName = document.getElementById('profileCharacterName')?.textContent?.trim() || 'Claude娘';
  return [...document.querySelectorAll('#characterCardsBar .card-chip')]
    .filter((chip) => chip.classList.contains('active') || chip.querySelector('input[type="checkbox"]')?.checked)
    .map((chip) => (chip.querySelector('span')?.textContent || '').trim())
    .filter((n) => n && n !== mainName);
}

function readDomSnapshotForNode() {
  if (typeof document === 'undefined') return {};
  return {
    speaker: document.getElementById('dialogueName')?.textContent?.trim() || 'Claude娘',
    sceneKey: document.getElementById('sceneProgress')?.textContent?.trim() || '書庫',
    excerpt: document.getElementById('dialogueText')?.textContent?.trim() || '',
    affinity: Number(document.getElementById('affVal')?.textContent?.trim()),
    activeCast: readActiveCastNames(),
  };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureAtlasModal() {
  if (typeof document === 'undefined') return null;
  let modal = document.getElementById('liveAtlasModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'liveAtlasModal';
  modal.className = 'la-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'AI 即時劇情時間軸與動態里程碑');
  modal.hidden = true;
  modal.innerHTML = `
    <div class="la-shell">
      <div class="la-head">
        <div class="la-title">
          <strong>🗺️ AI 即時劇情時間軸</strong>
          <small>實時演算因果樹・任意歷史節點即刻分歧・動態互動里程碑</small>
        </div>
        <div class="la-tabs">
          <button type="button" class="la-tab-btn is-active" data-latab="graph">🌿 即時因果路線圖</button>
          <button type="button" class="la-tab-btn" data-latab="milestones">🏆 動態里程碑與劇照冊</button>
          <button id="laCloseBtn" type="button" class="la-close-btn" aria-label="關閉時間軸">✕</button>
        </div>
      </div>
      <div class="la-body">
        <div id="laPanelGraph" class="la-panel"></div>
        <div id="laPanelMilestones" class="la-panel" hidden></div>
      </div>
    </div>
  `;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAtlasModal();
  });
  modal.querySelector('#laCloseBtn').onclick = closeAtlasModal;
  modal.querySelectorAll('.la-tab-btn').forEach((btn) => {
    btn.onclick = () => switchAtlasTab(btn.dataset.latab);
  });

  (document.body || document.documentElement).appendChild(modal);
  return modal;
}

function triggerLabel(type) {
  if (type === 'phone') return '📱 手機影響';
  if (type === 'desktop_app') return '💻 桌面活動';
  return '💬 AI 回合';
}

function renderGraphTab(host) {
  const st = atlasStore.read();
  const layout = computeGraphLayout(st);
  if (!selectedNodeId || !st.nodes.some((n) => n.id === selectedNodeId)) {
    selectedNodeId = st.activeNodeId || st.nodes[st.nodes.length - 1]?.id || '';
  }
  const activeNode = st.nodes.find((n) => n.id === selectedNodeId) || null;
  const lineage = activeNode ? atlasStore.getBranchLineage(activeNode.id) : [];

  const laneColors = ['#C85A26', '#D4A44C', '#7E9C74', '#B57463', '#9B85AD'];
  const edgeSvg = layout.edges.map((e) => {
    const mx = (e.x1 + e.x2) / 2;
    const pathD = `M ${e.x1} ${e.y1} C ${mx} ${e.y1}, ${mx} ${e.y2}, ${e.x2} ${e.y2}`;
    const branchObj = layout.lanes.find((l) => l.id === e.branchId);
    const col = laneColors[(branchObj?.laneIdx || 0) % laneColors.length];
    return `<path d="${pathD}" fill="none" stroke="${col}" stroke-width="${e.isForkEdge ? 2.6 : 2.2}" ${e.isForkEdge ? 'stroke-dasharray="5 3"' : ''} opacity="0.88" />`;
  }).join('');

  const nodeSvg = layout.positionedNodes.map((n) => {
    const col = laneColors[n.laneIdx % laneColors.length];
    const isSel = n.id === activeNode?.id;
    const isCur = n.id === st.activeNodeId;
    const r = isSel ? 13 : 10;
    const shortTitle = `${n.speaker}`.slice(0, 11);
    return `
      <g class="la-svg-node ${isSel ? 'is-selected' : ''} ${isCur ? 'is-head' : ''}" data-node-id="${escapeHtml(n.id)}" style="cursor:pointer;">
        <circle cx="${n.x}" cy="${n.y}" r="${r + 5}" fill="${col}" opacity="${isSel ? '0.24' : '0.08'}" />
        <circle cx="${n.x}" cy="${n.y}" r="${r}" fill="#17110E" stroke="${col}" stroke-width="${isSel ? 3 : 2}" />
        <text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="#FAF3E6" font-size="9.5" font-weight="700">${escapeHtml(n.id)}</text>
        <text x="${n.x}" y="${n.y + 27}" text-anchor="middle" fill="#E4D7C3" font-size="10.5" font-weight="600">${escapeHtml(shortTitle)}</text>
        <text x="${n.x}" y="${n.y + 40}" text-anchor="middle" fill="#B5A48F" font-size="9">${escapeHtml(n.triggerType === 'phone' ? '📱' : n.triggerType === 'desktop_app' ? '💻' : '💬')}</text>
      </g>
    `;
  }).join('');

  const laneLabelsSvg = layout.lanes.map((l) => {
    const col = laneColors[l.laneIdx % laneColors.length];
    return `<text x="12" y="${l.y + 4}" fill="${col}" font-size="10.5" font-weight="700">${escapeHtml(l.label.slice(0, 12))}</text>`;
  }).join('');

  const pendingBanner = st.pendingForkDirective
    ? `<div class="la-fork-pending" id="laForkPendingBanner">🔀 已設定下回合 AI 即時分歧：從 <strong>${escapeHtml(st.pendingForkDirective.anchorNodeId)}</strong>（${escapeHtml(st.pendingForkDirective.branchLabel)}）切出新走向${st.pendingForkDirective.userIntent ? ` — 「${escapeHtml(st.pendingForkDirective.userIntent)}」` : ''}</div>`
    : '';

  host.innerHTML = `
    <div class="la-summary-bar">
      <div class="la-kpis">
        <span>已記錄節點：<strong>${st.nodes.length}</strong></span>
        <span>即時分支數：<strong>${st.branches.length}</strong></span>
        <span>當前分支：<strong>${escapeHtml(st.branches.find((b) => b.id === st.activeBranchId)?.label || '主線實時演進')}</strong></span>
      </div>
      <div class="la-actions-bar">
        <button id="laCaptureCurrentBtn" type="button" class="la-mini-btn">＋ 紀錄當前畫面</button>
        <button id="laClearAtlasBtn" type="button" class="la-mini-btn is-danger">🗑 清空時間軸</button>
      </div>
    </div>
    ${pendingBanner}
    <div class="la-graph-wrap">
      ${st.nodes.length
        ? `<svg class="la-svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">${laneLabelsSvg}${edgeSvg}${nodeSvg}</svg>`
        : '<div class="la-empty">目前還沒有實時劇情節點，開始推進對話、互動手機或點上方「＋ 紀錄當前畫面」就會即時繪製因果分支圖喔 ✨</div>'}
    </div>
    <div class="la-inspector">
      ${activeNode ? `
        <div class="la-inspector-head">
          <div>
            <span class="la-badge">${triggerLabel(activeNode.triggerType)}</span>
            <strong>${escapeHtml(activeNode.id)} · ${escapeHtml(activeNode.speaker)}</strong>
            <small>${escapeHtml(activeNode.sceneKey)}${activeNode.affinity != null ? ` · 好感 ${activeNode.affinity}` : ''}</small>
          </div>
          ${activeNode.activeCast?.length ? `<span class="la-cast-tag">同台：${escapeHtml(activeNode.activeCast.join('、'))}</span>` : ''}
        </div>
        <p class="la-excerpt">${escapeHtml(activeNode.excerpt)}</p>
        ${activeNode.deltaSummary ? `<div class="la-delta-note">✦ 動態影響：${escapeHtml(activeNode.deltaSummary)}</div>` : ''}
        <div class="la-lineage">追溯脈絡：${lineage.map((x) => `<span>${escapeHtml(x.id)}</span>`).join(' → ')}</div>
        <div class="la-fork-box">
          <input id="laForkIntentInput" type="text" maxlength="120" placeholder="可選：輸入想讓 AI 從這裡即興改寫的新走向（例如：追問她藏起來的秘密）">
          <button id="laForkSubmitBtn" type="button" class="la-fork-btn">🔀 從此節點開啟 AI 即時分歧</button>
        </div>
      ` : '<div class="la-empty-sub">點選上方任一節點即可檢視完整對話摘要與發起即時分支</div>'}
    </div>
  `;

  host.querySelectorAll('.la-svg-node').forEach((g) => {
    g.onclick = () => {
      selectedNodeId = g.dataset.nodeId || '';
      renderGraphTab(host);
    };
  });

  const capBtn = host.querySelector('#laCaptureCurrentBtn');
  if (capBtn) {
    capBtn.onclick = () => {
      const snap = readDomSnapshotForNode();
      const { node } = atlasStore.recordNode({ triggerType: 'turn', ...snap });
      selectedNodeId = node.id;
      renderGraphTab(host);
    };
  }

  const clrBtn = host.querySelector('#laClearAtlasBtn');
  if (clrBtn) {
    clrBtn.onclick = () => {
      atlasStore.clearAtlas();
      selectedNodeId = '';
      renderGraphTab(host);
    };
  }

  const forkBtn = host.querySelector('#laForkSubmitBtn');
  if (forkBtn && activeNode) {
    forkBtn.onclick = () => {
      const intent = host.querySelector('#laForkIntentInput')?.value || '';
      atlasStore.forkFromNode(activeNode.id, intent);
      renderGraphTab(host);
    };
  }
}

function renderMilestonesTab(host) {
  const st = atlasStore.read();
  const unlocks = st.milestones || {};
  const unlockedCount = Object.keys(unlocks).length;

  host.innerHTML = `
    <div class="la-ms-header">
      <strong>🏆 實時動態里程碑（已解鎖 ${unlockedCount} / ${DYNAMIC_MILESTONE_DEFS.length}）</strong>
      <small>完全依照你在實時演算劇情、同台互動、手機抉擇與桌面遊戲中的真實行動動態解鎖，沒有固定劇本路線。</small>
    </div>
    <div class="la-ms-grid">
      ${DYNAMIC_MILESTONE_DEFS.map((m) => {
        const hit = unlocks[m.id];
        return `
          <article class="la-ms-card ${hit ? 'is-unlocked' : 'is-locked'}">
            <div class="la-ms-top">
              <span class="la-ms-icon">${m.icon}</span>
              <div>
                <strong>${escapeHtml(m.title)}</strong>
                <small>${hit ? `已於節點 ${escapeHtml(hit.nodeId || '實時互動')} 解鎖` : '待達成'}</small>
              </div>
              <span class="la-ms-pill">${hit ? '已達成' : '未解鎖'}</span>
            </div>
            <p>${escapeHtml(m.conditionText)}</p>
            ${hit?.reason ? `<div class="la-ms-evidence">✦ ${escapeHtml(hit.reason)}</div>` : ''}
          </article>
        `;
      }).join('')}
    </div>
  `;
}

export function switchAtlasTab(tabName) {
  activeTab = tabName === 'milestones' ? 'milestones' : 'graph';
  const modal = ensureAtlasModal();
  if (!modal) return;
  modal.querySelectorAll('.la-tab-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.latab === activeTab);
  });
  const gPanel = modal.querySelector('#laPanelGraph');
  const mPanel = modal.querySelector('#laPanelMilestones');
  gPanel.hidden = activeTab !== 'graph';
  mPanel.hidden = activeTab !== 'milestones';
  if (activeTab === 'graph') renderGraphTab(gPanel);
  else renderMilestonesTab(mPanel);
}

export function openAtlasModal(tab = 'graph') {
  const modal = ensureAtlasModal();
  if (!modal) return;
  modal.hidden = false;
  switchAtlasTab(tab);
}

export function closeAtlasModal() {
  const modal = document.getElementById('liveAtlasModal');
  if (modal) modal.hidden = true;
}

function registerLiveAtlasPlugin() {
  const reg = typeof window !== 'undefined' ? window.__claudePlugins : null;
  if (!reg || typeof reg.register !== 'function') return;
  if (reg.get?.('live-story-atlas')) return;
  reg.register(
    {
      id: 'live-story-atlas',
      name: 'AI 即時劇情時間軸與動態分歧',
      nameEn: 'Live AI Story Atlas',
      version: '1.0.0',
      builtin: false,
      category: 'story',
      description: '實時側錄 AI 回合與跨裝置事件，支援從歷史節點開啟即時分支演進與解鎖動態里程碑。',
      hooks: {
        onPrompt(ctx) {
          const st = atlasStore.read();
          const dirs = buildLiveAtlasDirectives(st);
          if (dirs.length && ctx && Array.isArray(ctx.extraDirectives)) {
            ctx.extraDirectives.push(...dirs);
            if (!ctx.dryRun) atlasStore.consumePendingFork();
          }
        },
        onTurn(ctx) {
          const snap = readDomSnapshotForNode();
          const lineText = String(ctx?.replyText || ctx?.dialogueText || snap.excerpt || '').trim();
          const speaker = String(ctx?.speaker || snap.speaker || 'Claude娘').trim();
          const scene = String(ctx?.sceneName || snap.sceneKey || '書庫').trim();
          const aff = Number.isFinite(Number(ctx?.affinity)) ? Number(ctx.affinity) : snap.affinity;
          const cast = Array.isArray(ctx?.activeCardNames) && ctx.activeCardNames.length
            ? ctx.activeCardNames
            : snap.activeCast;
          atlasStore.recordNode({
            triggerType: 'turn',
            speaker,
            sceneKey: scene,
            excerpt: lineText || snap.excerpt,
            activeCast: cast,
            affinity: aff,
          });
          const modal = document.getElementById('liveAtlasModal');
          if (modal && !modal.hidden) switchAtlasTab(activeTab);
        },
      },
    },
    { silent: true },
  );
}

function mountMenuAtlasTrigger() {
  if (typeof document === 'undefined') return;
  const menuMain = document.querySelector('#gmMenuMain .game-menu-grid') || document.getElementById('gmMenuMain');
  if (!menuMain || document.getElementById('gmMenuLiveAtlasBtn')) return;
  const btn = document.createElement('button');
  btn.id = 'gmMenuLiveAtlasBtn';
  btn.type = 'button';
  btn.className = 'game-menu-item';
  btn.textContent = '🗺️　即時劇情時間軸 (T)';
  btn.onclick = () => {
    document.getElementById('gameMenuCloseBtn')?.click();
    openAtlasModal('graph');
  };
  menuMain.appendChild(btn);
}

export function destroyLiveStoryAtlas() {
  if (atlasAbortController) {
    atlasAbortController.abort();
    atlasAbortController = null;
  }
  if (atlasMenuObserver) {
    try { atlasMenuObserver.disconnect(); } catch {}
    atlasMenuObserver = null;
  }
}

export function initLiveStoryAtlas() {
  if (typeof document === 'undefined') return;
  destroyLiveStoryAtlas();
  atlasAbortController = new AbortController();
  const { signal } = atlasAbortController;

  registerLiveAtlasPlugin();
  mountMenuAtlasTrigger();

  if (typeof window !== 'undefined') {
    window.addEventListener(
      'phone:action-impact',
      (e) => {
        const d = e?.detail || {};
        if (d.enabled === false) return;
        const effects = Array.isArray(d.effects) ? d.effects : [];
        const maxPos = effects.reduce((m, x) => Math.max(m, Number(x?.affinityDelta || 0)), 0);
        const targetSpeaker = effects[0]?.targetName || '手機聯動';
        const snap = readDomSnapshotForNode();
        atlasStore.recordNode({
          triggerType: 'phone',
          speaker: targetSpeaker,
          sceneKey: snap.sceneKey,
          excerpt: d.summary || '透過手機互動改變了夥伴心情',
          activeCast: snap.activeCast,
          affinity: snap.affinity,
          deltaSummary: d.summary || '',
          meta: { maxPositiveDelta: maxPos, effectCount: effects.length },
        });
        const modal = document.getElementById('liveAtlasModal');
        if (modal && !modal.hidden) switchAtlasTab(activeTab);
      },
      { signal },
    );

    window.addEventListener(
      'pc-device:activity',
      (e) => {
        const d = e?.detail || {};
        const snap = readDomSnapshotForNode();
        atlasStore.recordNode({
          triggerType: 'desktop_app',
          speaker: d.partner || '書桌終端',
          sceneKey: snap.sceneKey,
          excerpt: d.summary || d.title || '完成桌面裝置互動',
          activeCast: snap.activeCast,
          affinity: snap.affinity,
          deltaSummary: d.title || '',
          meta: { kind: d.kind || '', won: Boolean(d.won) },
        });
        const modal = document.getElementById('liveAtlasModal');
        if (modal && !modal.hidden) switchAtlasTab(activeTab);
      },
      { signal },
    );

    window.addEventListener(
      'multi-char:cast-changed',
      () => {
        atlasStore.patch((s) => {
          evaluateDynamicMilestones(s, { activeCast: readActiveCastNames() });
          return s;
        });
        const modal = document.getElementById('liveAtlasModal');
        if (modal && !modal.hidden) switchAtlasTab(activeTab);
      },
      { signal },
    );

    window.addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const modal = document.getElementById('liveAtlasModal');
        if (e.key === 'Escape' && modal && !modal.hidden) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeAtlasModal();
          return;
        }
        const tag = String(e.target?.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
        if (e.key !== 't' && e.key !== 'T') return;
        const tab = document.getElementById('tab-story');
        if (!tab || tab.hidden || !tab.classList.contains('active')) return;
        if (document.querySelector('#gameMenu:not([hidden]), #storyExitScreen:not([hidden]), #mcStudioModal:not([hidden]), #pcDeviceModal:not([hidden]), #vnShortcutsModal:not([hidden])')) return;
        if (document.getElementById('sgPhonePanel')?.classList.contains('is-open')) return;
        e.preventDefault();
        if (modal && !modal.hidden) closeAtlasModal();
        else openAtlasModal('graph');
      },
      { capture: true, signal },
    );
  }

  if (typeof MutationObserver === 'function') {
    atlasMenuObserver = new MutationObserver(() => {
      registerLiveAtlasPlugin();
      mountMenuAtlasTrigger();
    });
    atlasMenuObserver.observe(document.body || document.documentElement, { childList: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLiveStoryAtlas, { once: true });
  } else {
    initLiveStoryAtlas();
  }
}

if (typeof window !== 'undefined') {
  window.__liveStoryAtlas = {
    open: openAtlasModal,
    close: closeAtlasModal,
    switchTab: switchAtlasTab,
    store: atlasStore,
    recordNode: (payload) => atlasStore.recordNode(payload),
    forkFromNode: (nodeId, intent) => atlasStore.forkFromNode(nodeId, intent),
    getGraphLayout: () => computeGraphLayout(atlasStore.read()),
    destroy: destroyLiveStoryAtlas,
  };
}
