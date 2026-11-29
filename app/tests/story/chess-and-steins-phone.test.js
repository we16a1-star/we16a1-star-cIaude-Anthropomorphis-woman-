import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PIECE_GLYPHS,
  sqToAlgebraic,
  createInitialChessState,
  isInCheck,
  getLegalMoves,
  getAllLegalMoves,
  applyMove,
  getGameStatus,
  chooseAiMove,
} from '../../www/chess-engine.js';

import {
  QUICK_MSG_MAX_CHARS,
  PHONE_SCHEMA_VERSION,
  INITIAL_MAILS,
  AI_GIRL_AVATARS,
  AI_GIRL_TRIGGER_POOL,
  getPartnerAvatarUrl,
  validateQuickMessage,
  computePhoneActionEffects,
  filterEffectsByActiveCast,
  buildStoryContextFromState,
  extractStoryExcerpt,
  buildOpeningMailForContext,
  buildStorySyncedMail,
  buildContextQuickPresets,
  buildDialGreeting,
  buildPhoneStoryDirectives,
  SteinsPhoneStore,
} from '../../www/steins-phone.js';

function createMockStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
}

function emptyBoardState(turn = 'w') {
  const state = createInitialChessState();
  state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
  state.castling = { wK: false, wQ: false, bK: false, bQ: false };
  state.enPassant = null;
  state.turn = turn;
  return state;
}

test('西洋棋：初始棋盤布局、座標換算與開局 20 種合法步法', () => {
  const st = createInitialChessState();
  assert.equal(PIECE_GLYPHS.wK, '♔');
  assert.equal(PIECE_GLYPHS.bK, '♚');
  assert.equal(sqToAlgebraic(7, 4), 'e1');
  assert.equal(sqToAlgebraic(0, 0), 'a8');
  assert.equal(st.board[7][4], 'wK');
  assert.equal(st.board[0][4], 'bK');
  assert.equal(getAllLegalMoves(st, 'w').length, 20);
  const e2Moves = getLegalMoves(st, 6, 4).map((m) => sqToAlgebraic(m.to.r, m.to.c));
  assert.deepEqual(e2Moves.sort(), ['e3', 'e4']);
});

test('西洋棋：支持王車易位、受攻擊格禁易位與權限消除', () => {
  const st = emptyBoardState('w');
  st.board[7][4] = 'wK';
  st.board[7][7] = 'wR';
  st.board[7][0] = 'wR';
  st.board[0][4] = 'bK';
  st.castling = { wK: true, wQ: true, bK: false, bQ: false };

  const kingTargets = getLegalMoves(st, 7, 4).map((m) => sqToAlgebraic(m.to.r, m.to.c));
  assert.ok(kingTargets.includes('g1'), '應該允許短易位');
  assert.ok(kingTargets.includes('c1'), '應該允許長易位');

  // 若黑車控制 f1 (7,5)，不可進行短易位
  const attacked = emptyBoardState('w');
  attacked.board[7][4] = 'wK';
  attacked.board[7][7] = 'wR';
  attacked.board[7][0] = 'wR';
  attacked.board[0][4] = 'bK';
  attacked.board[2][5] = 'bR';
  attacked.castling = { wK: true, wQ: true, bK: false, bQ: false };
  const attackedTargets = getLegalMoves(attacked, 7, 4).map((m) => sqToAlgebraic(m.to.r, m.to.c));
  assert.equal(attackedTargets.includes('g1'), false, '途經格受將時應禁止短易位');
  assert.ok(attackedTargets.includes('c1'), '未受阻的長易位應仍可用');

  // 執行長易位並檢查王／車最終位置與 SAN
  const afterCastle = applyMove(st, { from: { r: 7, c: 4 }, to: { r: 7, c: 2 }, castling: 'Q' });
  assert.equal(afterCastle.board[7][2], 'wK');
  assert.equal(afterCastle.board[7][3], 'wR');
  assert.equal(afterCastle.board[7][0], null);
  assert.equal(afterCastle.castling.wK, false);
  assert.equal(afterCastle.castling.wQ, false);
  assert.equal(afterCastle.moveHistory.at(-1).san, 'O-O-O');
});

test('西洋棋：支持吃過路兵與兵底線升變', () => {
  let st = emptyBoardState('b');
  st.board[7][4] = 'wK';
  st.board[0][4] = 'bK';
  st.board[3][3] = 'wP'; // d5
  st.board[1][4] = 'bP'; // e7
  st = applyMove(st, { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }); // e7 -> e5
  assert.deepEqual(st.enPassant, { r: 2, c: 4 });

  const pawnMoves = getLegalMoves(st, 3, 3);
  const epMove = pawnMoves.find((m) => m.enPassant && m.to.r === 2 && m.to.c === 4);
  assert.ok(epMove, '應能產生吃過路兵走法');

  const afterEp = applyMove(st, epMove);
  assert.equal(afterEp.board[2][4], 'wP');
  assert.equal(afterEp.board[3][4], null, '被過路吃掉的黑兵應移除');
  assert.deepEqual(afterEp.captured.w, ['bP']);

  // 升變為皇后與騎士
  const promoState = emptyBoardState('w');
  promoState.board[7][4] = 'wK';
  promoState.board[0][4] = 'bK';
  promoState.board[1][0] = 'wP';
  const afterQ = applyMove(promoState, { from: { r: 1, c: 0 }, to: { r: 0, c: 0 } });
  assert.equal(afterQ.board[0][0], 'wQ');
  const afterN = applyMove(promoState, { from: { r: 1, c: 0 }, to: { r: 0, c: 0 }, promotion: 'N' });
  assert.equal(afterN.board[0][0], 'wN');
});

test('西洋棋：愚人將死 (Fool Mate) 判定與 AI 貪吃/求勝邏輯', () => {
  let st = createInitialChessState();
  st = applyMove(st, { from: { r: 6, c: 5 }, to: { r: 5, c: 5 } }); // 1. f3
  st = applyMove(st, { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }); // ... e5
  st = applyMove(st, { from: { r: 6, c: 6 }, to: { r: 4, c: 6 } }); // 2. g4
  st = applyMove(st, { from: { r: 0, c: 3 }, to: { r: 4, c: 7 } }); // ... Qh4#

  assert.equal(isInCheck(st, 'w'), true);
  assert.equal(getGameStatus(st), 'checkmate');
  assert.equal(getAllLegalMoves(st, 'w').length, 0);
  assert.ok(st.moveHistory.at(-1).san.endsWith('#'));

  // 測試 AI 在 normal 與 hard 難度皆會在規定時間內吃下白方白送的皇后
  const trap = emptyBoardState('b');
  trap.board[0][4] = 'bK';
  trap.board[7][4] = 'wK';
  trap.board[0][3] = 'bR';
  trap.board[3][3] = 'wQ'; // d5 白后無保護
  const t0 = Date.now();
  const bestHard = chooseAiMove(trap, 'hard');
  const elapsed = Date.now() - t0;
  assert.ok(bestHard, 'AI 應回傳合法著法');
  assert.equal(sqToAlgebraic(bestHard.to.r, bestHard.to.c), 'd5', 'AI 應優先吃下免費皇后');
  assert.ok(elapsed < 800, `hard 搜尋不應卡頓（耗時 ${elapsed}ms）`);
});

test('手機：單女主預設故事同步、80字私訊檢核與開關控制（無未登場角與跳戲詞）', () => {
  assert.equal(validateQuickMessage('').ok, false);
  const ok80 = validateQuickMessage('哈'.repeat(QUICK_MSG_MAX_CHARS));
  assert.equal(ok80.ok, true);
  assert.equal(ok80.length, 80);
  assert.equal(validateQuickMessage('哈'.repeat(QUICK_MSG_MAX_CHARS + 1)).ok, false);

  const poolAndInitText = JSON.stringify({ INITIAL_MAILS, AI_GIRL_TRIGGER_POOL });
  assert.ok(!/世界線|變動率|D-Mail|Reading Steiner|命運石|Token|底層重構|開源評測/.test(poolAndInitText), '預設簡訊不應包含世界線／寫碼等跳戲詞彙');

  // 預設單女主故事：僅 1 封 Claude娘 來信，不可混入未出場角色
  assert.equal(INITIAL_MAILS.length, 1);
  assert.equal(INITIAL_MAILS[0].sender, 'Claude娘');

  const store = new SteinsPhoneStore(createMockStorage());
  assert.equal(store.isEnabled(), true);
  assert.equal(store.read().mails.length, 1);
  assert.equal(store.read().mails[0].id, 'mail_opening_claude');

  const kwRes = store.selectMailReply('mail_opening_claude', 'k_claude_open_check');
  assert.ok(kwRes.selected);
  assert.equal(kwRes.state.pendingTrigger.type, 'mail_reply');
  assert.equal(kwRes.impact.effects.length, 1);
  assert.equal(kwRes.impact.effects[0].targetName, 'Claude娘');

  let dirs = buildPhoneStoryDirectives(store.read());
  assert.ok(dirs.some((d) => d.includes('Claude娘') && d.includes('並肩校勘') || d.includes('校勘書頁')));
  assert.ok(!/DeepSeek娘|Gemini娘|GPT娘|Grok娘|同台互動/.test(dirs.join('\n')), '單人線指令不應出現未登場角色');
  assert.ok(!/世界線|變動率|D-Mail|Reading Steiner|命運石/.test(dirs.join('\n')));
  assert.ok(!dirs.join('\n').includes('切勿跳戲或憑空引入本局未出場的角色'), '同步語已改用精簡版，降低每回合 token');

  // 回合結束後消化 pendingTrigger 與 lastActionImpact，避免下回合重複洩漏舊手機動作
  store.consumeTurnImpact({
    storyKey: 'default',
    mainCharName: 'Claude娘',
    activeCast: ['Claude娘'],
    lastSceneExcerpt: '雨聲落在窗櫺上，她將熱茶推到你手邊。',
  });
  assert.deepEqual(buildPhoneStoryDirectives(store.read()), []);

  // 關閉手機功能後，不應注入任何手機劇情指令
  store.setEnabled(false);
  assert.equal(store.isEnabled(), false);
  assert.deepEqual(buildPhoneStoryDirectives(store.read()), []);

  // 重新開啟並發送單人線主動私訊（未點名特定 AI 娘 -> 僅作用於目前女主 Claude娘）
  store.setEnabled(true);
  const qRes = store.sendQuickMessage('外頭雨還很大，這壺紅茶先溫著吧');
  assert.equal(qRes.ok, true);
  assert.deepEqual(qRes.impact.effects.map((e) => e.targetName), ['Claude娘']);
  dirs = buildPhoneStoryDirectives(store.read());
  assert.ok(dirs.some((d) => d.includes('手機動作｜主動傳訊給角色') && d.includes('這壺紅茶先溫著吧')));

  store.triggerIncomingCall('Claude娘', '緊急確認');
  store.resolveCall('rejected');
  assert.deepEqual(store.read().lastActionImpact.effects.map((e) => e.targetName), ['Claude娘']);
  dirs = buildPhoneStoryDirectives(store.read());
  assert.ok(dirs.some((d) => d.includes('手機動作｜來電未接分歧')));
});

test('手機：女主切換（GLM娘／自訂角色×世界觀）、回合劇情同步、多存檔隔離與版本遷移', () => {
  assert.equal(getPartnerAvatarUrl('GLM娘'), 'assets/ai-girls/glm-z.jpg');
  assert.equal(AI_GIRL_AVATARS.GLM娘, 'assets/ai-girls/glm-z.jpg');
  assert.ok(AI_GIRL_TRIGGER_POOL.GLM娘);

  // 1. 切換主女主為 GLM娘 且無同台夥伴時，開局簡訊與通話皆對齊 GLM娘
  const store = new SteinsPhoneStore(createMockStorage());
  const glmCtx = buildStoryContextFromState(
    {
      characterName: 'GLM娘',
      characterCards: [],
      characterCardIds: [],
      worldSetting: '',
      storyClock: { mode: 'story', enabled: true, day: 2, slot: 2 },
      affection: 68,
      storyEmotion: 'gentle',
      history: [
        { role: 'ai', text: '<emotion:gentle>GLM娘抱緊黑色《GLM Model》筆記書，微微抬眼看向你。</emotion:gentle>' },
      ],
    },
    null,
    'slot_glm',
  );
  assert.equal(glmCtx.clockLabel, '第 2 天・晚上');
  assert.equal(glmCtx.affectionStage, '在意');
  assert.ok(!glmCtx.lastSceneExcerpt.includes('<emotion'));

  const syncedGlm = store.syncStoryContext(glmCtx, { resetIfChanged: true });
  assert.equal(syncedGlm.mails[0].sender, 'GLM娘');
  assert.ok(syncedGlm.mails[0].subject.includes('GLM Model'));
  assert.ok(buildDialGreeting('GLM娘', glmCtx).includes('GLM Model'));

  // 2. 自訂女主 + 自訂現代世界觀（無「知識之塔」假設）
  const customCtx = buildStoryContextFromState(
    {
      storyRunId: 'cafe_run',
      characterName: '林星雨',
      worldSetting: '現代海邊咖啡館的午後晴天，海風與手沖咖啡香氣。',
      storyClock: { mode: 'story', enabled: true, day: 2, slot: 2 },
      affection: 45,
      history: [{ role: 'ai', text: '林星雨擦拭著玻璃杯，朝窗外海浪輕笑了一下。' }],
    },
    null,
    'slot_custom',
  );
  assert.equal(customCtx.isCustomWorld, true);
  const customOpen = buildOpeningMailForContext(customCtx);
  assert.equal(customOpen.sender, '林星雨');
  assert.ok(!/知識之塔|風紀委員|伯爵紅茶/.test(`${customOpen.subject} ${customOpen.body}`));

  const presets = buildContextQuickPresets(customCtx);
  assert.ok(presets.every((p) => !/DeepSeek|Gemini|GPT|Grok/.test(p)), '單人自訂線範例不可出現未登場 AI 娘');

  const syncedMail = buildStorySyncedMail(customCtx, '林星雨', 2);
  assert.ok(syncedMail.subject.includes('第 2 天・晚上'));
  assert.ok(syncedMail.body.includes('擦拭著玻璃杯'));

  // 3. 存檔槽位隔離：切回 default 槽位仍保有 Claude娘 的獨立記錄與全局外觀偏好
  store.patch((s) => { s.wallpaper = 'indigo_starlight'; return s; });
  const backDefault = store.syncStoryContext({ storyKey: 'default', mainCharName: 'Claude娘', activeCast: ['Claude娘'] });
  assert.equal(backDefault.storyContext.mainCharName, 'Claude娘');
  assert.equal(backDefault.wallpaper, 'indigo_starlight');

  // 4. 實際開啟多角色同台陣容時，跨角色吃醋／連鎖簡訊才精準對已啟用角色生效
  const multiCtx = {
    storyKey: 'slot_multi:run1',
    mainCharName: 'Claude娘',
    activeCast: ['Claude娘', 'DeepSeek娘', 'Gemini娘', 'Grok娘', 'GLM娘'],
  };
  store.syncStoryContext(multiCtx, { resetIfChanged: true });
  store.pushIncomingMail({ ...AI_GIRL_TRIGGER_POOL.DeepSeek娘 });
  const dsRes = store.selectMailReply('mail_deepseek_cot', 'k_ds_feishui');
  assert.ok(dsRes.impact.effects.some((e) => e.targetName === 'DeepSeek娘' && e.affinityDelta === 10));
  assert.ok(dsRes.impact.effects.some((e) => e.targetName === 'Gemini娘' && e.affinityDelta < 0));
  assert.ok(store.read().mails.some((m) => m.id === 'mail_followup_gemini_jealous_ds'), '同台有 Gemini娘 才應觸發吃醋連鎖信');

  // filterEffectsByActiveCast 過濾未在場角色
  const filteredOnlyClaude = filterEffectsByActiveCast(
    [
      { targetName: 'Gemini娘', affinityDelta: -4, moodTag: '吃醋' },
      { targetName: 'Claude娘', affinityDelta: 5, moodTag: '專注' },
    ],
    ['Claude娘'],
    'Claude娘',
  );
  assert.deepEqual(filteredOnlyClaude.map((e) => e.targetName), ['Claude娘']);

  // 5. 舊版 schema v1 / v2 自動遷移至 v3，清理脫離劇情的舊版信件並保留偏好設定
  for (const legacyVersion of [1, 2]) {
    const mockStorage = createMockStorage();
    mockStorage.setItem('claude_novel_steins_phone_v1', JSON.stringify({
      schemaVersion: legacyVersion,
      enabled: false,
      wallpaper: 'crt_amber',
      divergence: '1.048596',
      mails: [{ id: 'old_worldline', subject: '20:48舊簡訊', keywords: [] }],
    }));
    const migratedStore = new SteinsPhoneStore(mockStorage);
    const migrated = migratedStore.read();
    assert.equal(migrated.schemaVersion, PHONE_SCHEMA_VERSION);
    assert.equal(migrated.enabled, false);
    assert.equal(migrated.wallpaper, 'crt_amber');
    assert.equal(migrated.mails.length, 1);
    assert.equal(migrated.mails[0].id, 'mail_opening_claude');
    assert.ok(!migrated.mails.some((m) => m.id === 'old_worldline'));
  }

  // extractStoryExcerpt 清除標記與截取乾淨句尾
  assert.equal(extractStoryExcerpt('<emotion:happy>燈火溫柔。\n「早安。」</emotion:happy>', 20), '「早安。」');
});
