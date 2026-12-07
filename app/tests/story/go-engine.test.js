import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GO_BOARD_SIZE,
  isQwenHeroine,
  goCoordLabel,
  createInitialGoState,
  getGroupAndLiberties,
  isLegalGoMove,
  getLegalGoMoves,
  applyGoMove,
  applyGoPass,
  applyGoResign,
  getGoStatus,
  scoreGoBoard,
  chooseGoAiMove,
} from '../../www/go-engine.js';
import { resolveBoardGameMode } from '../../www/pc-gadgets-minigames.js';

test('圍棋切換：使用千問娘時自動切換為圍棋，其餘角色維持西洋棋', () => {
  for (const qName of ['千問娘', '通義千問娘', 'Qwen娘', 'Qwen', 'qwen_fan']) {
    assert.equal(isQwenHeroine(qName), true, `${qName} 應辨識為千問娘`);
    assert.equal(resolveBoardGameMode(qName), 'go', `${qName} 應開啟圍棋`);
  }
  for (const other of ['Claude娘', '克勞德', 'GPT娘', 'DeepSeek娘', 'Gemini娘', 'Kimi娘', 'Grok娘', 'GLM娘']) {
    assert.equal(isQwenHeroine(other), false, `${other} 不應誤判為千問娘`);
    assert.equal(resolveBoardGameMode(other), 'chess', `${other} 應維持西洋棋`);
  }
});

test('圍棋規則：初始 9×9 棋盤、座標（略過 I）、提子與禁止自殺手', () => {
  const st0 = createInitialGoState();
  assert.equal(st0.size, GO_BOARD_SIZE);
  assert.equal(st0.turn, 'b');
  assert.equal(getLegalGoMoves(st0).length, 81);
  assert.equal(goCoordLabel(4, 4), 'E5');
  assert.equal(goCoordLabel(0, 8), 'J9');

  // 角部提子測試：白子落 (0,0)，黑子佔 (0,1) 與 (1,0) 提掉白子
  let st = createInitialGoState();
  st.board[0][0] = 'w';
  st.board[0][1] = 'b';
  assert.equal(getGroupAndLiberties(st.board, 0, 0).liberties.size, 1);
  // 白子若此時落 (1,0) 是多一氣不算自殺；改測黑子包圍後白子不能自殺於 (0,0)
  st = applyGoMove(st, 1, 0);
  assert.ok(st, '黑落 (1,0) 應成功提子');
  assert.equal(st.board[0][0], null, '白子 (0,0) 應已被提走');
  assert.equal(st.captured.b, 1, '黑方提子數應為 1');
  assert.equal(st.turn, 'w');
  assert.equal(isLegalGoMove(st, 0, 0), false, '白方在無氣角點 (0,0) 落子應因禁止自殺而被擋下');
});

test('圍棋規則：簡單打劫（Ko）防無限循環、雙虛手終局與中國數子法計分', () => {
  // 構造標準打劫棋形：黑 (0,1)(1,0)(1,2)、白 (0,2)(1,3)(2,1)(2,2)，黑先提白 (1,1)
  const st = createInitialGoState();
  st.board[0][1] = 'b';
  st.board[1][0] = 'b';
  st.board[2][1] = 'b';
  st.board[0][2] = 'w';
  st.board[1][1] = 'w';
  st.board[1][3] = 'w';
  st.board[2][2] = 'w';
  // 黑落 (1,2) 提白 (1,1)，此時黑 (1,2) 恰剩 (1,1) 一口氣構成打劫
  const afterKo = applyGoMove(st, 1, 2);
  assert.ok(afterKo);
  assert.equal(afterKo.board[1][1], null);
  assert.deepEqual(afterKo.koPoint, { r: 1, c: 1 }, '應標記打劫禁著點 (1,1)');
  assert.equal(isLegalGoMove(afterKo, 1, 1), false, '白方不得立即回提打劫點');

  // 白方虛手後打劫禁著解除；連續兩次虛手進入終局並數子計分
  const afterPass1 = applyGoPass(afterKo);
  assert.equal(afterPass1.koPoint, null);
  assert.equal(getGoStatus(afterPass1), 'playing');
  const afterPass2 = applyGoPass(afterPass1);
  assert.equal(getGoStatus(afterPass2), 'ended');

  const sc = scoreGoBoard(afterPass2);
  assert.equal(sc.komi, 5.5);
  assert.ok(sc.blackTotal > 0 && sc.whiteTotal > 0);
  assert.ok(sc.winner === 'b' || sc.winner === 'w');

  // 認輸判定
  const resigned = applyGoResign(createInitialGoState(), 'b');
  assert.equal(getGoStatus(resigned), 'ended');
  assert.equal(scoreGoBoard(resigned).winner, 'w');
});

test('圍棋 AI：三階難度會即時提吃叫吃子，並輸出合法手', () => {
  const st = createInitialGoState();
  st.turn = 'w';
  // 場上放一顆僅剩 (0,1) 一氣的黑子於角部 (0,0)
  st.board[0][0] = 'b';
  st.board[1][0] = 'w';
  for (const diff of ['normal', 'hard']) {
    const mv = chooseGoAiMove(st, diff);
    assert.equal(mv.pass, false);
    assert.equal(mv.r, 0, `${diff} 難度應即時提吃叫吃黑子`);
    assert.equal(mv.c, 1, `${diff} 難度應即時提吃叫吃黑子`);
  }
  const easyMv = chooseGoAiMove(createInitialGoState(), 'easy');
  assert.equal(easyMv.pass, false);
  assert.equal(isLegalGoMove(createInitialGoState(), easyMv.r, easyMv.c), true);
});
