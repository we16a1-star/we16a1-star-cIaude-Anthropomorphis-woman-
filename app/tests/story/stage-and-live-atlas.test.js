import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveCompanionPortrait,
  computeStageSlots,
  detectSpeakingCharacter,
} from '../../www/stage-cast-overlay.js';

import {
  DYNAMIC_MILESTONE_DEFS,
  LiveStoryAtlasStore,
  computeGraphLayout,
  buildLiveAtlasDirectives,
} from '../../www/live-story-atlas.js';

function createMockStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('stage-cast-overlay: resolveCompanionPortrait 支援 AI 娘與自訂圖', () => {
  assert.equal(resolveCompanionPortrait({ name: 'GPT娘' }), 'assets/ai-girls/gpt-dragon.jpg');
  assert.equal(resolveCompanionPortrait({ name: 'DeepSeek娘' }), 'assets/ai-girls/deepseek-whale.jpg');
  assert.equal(resolveCompanionPortrait({ name: 'Grok娘' }), 'assets/ai-girls/grok-vampaxe.jpg');
  assert.equal(resolveCompanionPortrait({ name: '未知夥伴', avatar: 'data:image/png;base64,abc' }), 'data:image/png;base64,abc');
  assert.equal(resolveCompanionPortrait({ name: '無圖角色', avatar: '' }), 'assets/expressions/happy.webp');
});

test('stage-cast-overlay: computeStageSlots 依寬度與人數分配零遮擋側翼站位', () => {
  const trio = [
    { id: '1', name: 'GPT娘' },
    { id: '2', name: 'DeepSeek娘' },
    { id: '3', name: 'Gemini娘' },
    { id: '4', name: 'Kimi娘' },
  ];
  const wideSlots = computeStageSlots(trio, 1280);
  assert.equal(wideSlots.length, 3);
  assert.deepEqual(wideSlots.map((s) => s.side), ['left', 'right', 'far-left']);

  const narrowSlots = computeStageSlots(trio, 640);
  assert.equal(narrowSlots.length, 1);
  assert.equal(narrowSlots[0].side, 'left');
});

test('stage-cast-overlay: detectSpeakingCharacter 能辨識主欄與對話前綴', () => {
  const cast = ['GPT娘', 'DeepSeek娘', 'Kimi娘', 'Grok娘'];
  assert.equal(detectSpeakingCharacter('DeepSeek娘', '……', cast), 'DeepSeek娘');
  assert.equal(detectSpeakingCharacter('', 'Kimi娘：「先對照第 3 頁伏筆。」', cast), 'Kimi娘');
  assert.equal(detectSpeakingCharacter('', 'Grok娘：「哼哼～別藏了。」', ['GPT娘', 'Grok娘']), 'Grok娘');
  assert.equal(detectSpeakingCharacter('Claude娘', '我在這裡。', cast), 'Claude娘');
});

test('live-story-atlas: LiveStoryAtlasStore 實時節點記錄、即時分歧、動態里程碑與圖表座標計算', () => {
  const store = new LiveStoryAtlasStore(createMockStorage());
  assert.equal(DYNAMIC_MILESTONE_DEFS.length, 6);

  const n1 = store.recordNode({
    triggerType: 'turn',
    speaker: 'Claude娘',
    sceneKey: '古老書庫',
    excerpt: '她將黃銅懷錶輕輕放到桌面上。',
    activeCast: ['GPT娘'],
    affinity: 56,
  });
  assert.equal(n1.node.id, 'n_1');
  assert.ok(n1.state.milestones.first_ensemble);

  const n2 = store.recordNode({
    triggerType: 'phone',
    speaker: 'DeepSeek娘',
    sceneKey: '古老書庫',
    excerpt: '回覆了肥魚湯簡訊，好感度上升',
    activeCast: ['GPT娘', 'DeepSeek娘'],
    affinity: 80,
    deltaSummary: 'DeepSeek娘 +10',
    meta: { maxPositiveDelta: 10 },
  });
  assert.equal(n2.node.parentId, 'n_1');
  assert.ok(n2.state.milestones.phone_ripple);
  assert.ok(n2.state.milestones.deep_bond);
  assert.ok(n2.state.milestones.full_cast_party);

  const n3 = store.recordNode({
    triggerType: 'desktop_app',
    speaker: 'GPT娘',
    sceneKey: '古老書庫',
    excerpt: '第 14 回合將死戰勝 GPT娘',
    activeCast: ['GPT娘', 'DeepSeek娘'],
    affinity: 82,
    meta: { kind: 'chess', won: true },
  });
  assert.ok(n3.state.milestones.chess_master);

  // 從歷史節點 n_1 發起 AI 即時分歧
  const forked = store.forkFromNode('n_1', '追問懷錶背面的編號來源');
  assert.equal(forked.ok, true);
  assert.equal(forked.branch.id, 'branch_2');
  assert.ok(forked.state.milestones.live_fork);

  const directives = buildLiveAtlasDirectives(store.read());
  assert.equal(directives.length, 1);
  assert.match(directives[0], /AI 即時分支推演/);
  assert.match(directives[0], /追問懷錶背面的編號來源/);

  // 分歧後記錄新回合，應該掛載在 branch_2 且 parentId 為 n_1
  const n4 = store.recordNode({
    triggerType: 'turn',
    speaker: 'Claude娘',
    sceneKey: '書庫密室',
    excerpt: '既然你主動提起編號，我們直接推開書櫃後面的暗門吧。',
    activeCast: ['GPT娘', 'DeepSeek娘'],
    affinity: 84,
  });
  assert.equal(n4.node.branchId, 'branch_2');
  assert.equal(n4.node.parentId, 'n_1');

  const lineage = store.getBranchLineage('n_4');
  assert.deepEqual(lineage.map((x) => x.id), ['n_1', 'n_4']);

  const layout = computeGraphLayout(store.read());
  const forkEdge = layout.edges.find((e) => e.fromId === 'n_1' && e.toId === 'n_4');
  assert.ok(forkEdge);
  assert.equal(forkEdge.isForkEdge, true);
  assert.ok(forkEdge.y2 > forkEdge.y1);

  store.consumePendingFork();
  assert.deepEqual(buildLiveAtlasDirectives(store.read()), []);
});

test('live-story-atlas: computeGraphLayout 多節點同深度不重疊且容忍異常存檔資料', () => {
  const layout = computeGraphLayout({
    branches: [{ id: 'main', label: null }, null],
    nodes: [
      { id: 'a', branchId: 'main', parentId: null, triggerType: 'turn', speaker: 'A', sceneKey: 'S', excerpt: '1' },
      { id: 'b', branchId: 'main', parentId: null, triggerType: 'turn', speaker: 'B', sceneKey: 'S', excerpt: '2' },
      { id: 'c', branchId: 'main', parentId: null, triggerType: 'turn', speaker: 'C', sceneKey: 'S', excerpt: '3' },
    ],
  });
  const xs = layout.positionedNodes.map((n) => n.x);
  assert.equal(new Set(xs).size, 3);
});
