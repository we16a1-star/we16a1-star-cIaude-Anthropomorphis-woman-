/**
 * go-engine.js — 純 ESM 九路圍棋核心引擎與三階 AI（供千問娘專屬圍棋手談與 Node 測試共用）
 *
 * 完整實作標準九路圍棋規則：
 *   - 黑先白後（玩家執黑 `'b'`，千問娘執白 `'w'`，標準中國數子法貼目 5.5 目）
 *   - 氣數計算、連通棋塊、自動提子、禁止自殺手、簡單打劫（Ko）防循環
 *   - 虛手（Pass）、雙虛手終局自動點目（含地盤標記與勝負目差）、認輸（Resign）
 *   - 三階圍棋 AI（easy 入門／normal 標準／hard 進階二層前瞻，具備提子、逃吃、叫吃、避填真眼與星位佈局意識）
 */

export const GO_BOARD_SIZE = 9;
export const GO_DEFAULT_KOMI = 5.5;
export const GO_STAR_POINTS = Object.freeze([
  [2, 2], [2, 6], [4, 4], [6, 2], [6, 6]
]);

const COL_LABELS = 'ABCDEFGHJ'; // 圍棋慣例略過字母 I
const DIRS = Object.freeze([[-1, 0], [1, 0], [0, -1], [0, 1]]);

/** 判斷目前主角或對弈夥伴是否為千問娘 */
export function isQwenHeroine(nameOrId = '') {
  const clean = String(nameOrId || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    clean === 'qwen_fan' ||
    clean === 'qwen' ||
    clean === 'qwen娘' ||
    clean === '千問娘' ||
    clean === '通義千問娘' ||
    clean.includes('千問') ||
    clean.includes('qwen')
  );
}

export function goCoordLabel(r, c, size = GO_BOARD_SIZE) {
  if (r < 0 || r >= size || c < 0 || c >= size) return 'PASS';
  const col = COL_LABELS[c] || String.fromCharCode(65 + c);
  const row = size - r;
  return `${col}${row}`;
}

export function createInitialGoState(size = GO_BOARD_SIZE, komi = GO_DEFAULT_KOMI) {
  const board = Array.from({ length: size }, () => Array(size).fill(null));
  return {
    size,
    komi,
    board,
    turn: 'b', // 黑先白後
    captured: { b: 0, w: 0 }, // captured.b = 黑方提掉的白子數
    koPoint: null,
    consecutivePasses: 0,
    resigned: null,
    lastMove: null,
    moveHistory: []
  };
}

function cloneBoard(board) {
  return board.map((row) => row.slice());
}

export function opponentOf(color) {
  return color === 'b' ? 'w' : 'b';
}

/** 計算指定棋子所屬連通塊與氣（liberties） */
export function getGroupAndLiberties(board, startR, startC) {
  const size = board.length;
  const color = board[startR]?.[startC];
  if (!color) return { stones: [], liberties: new Set() };

  const visited = new Set([`${startR},${startC}`]);
  const stones = [{ r: startR, c: startC }];
  const liberties = new Set();
  const stack = [{ r: startR, c: startC }];

  while (stack.length > 0) {
    const { r, c } = stack.pop();
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      const cell = board[nr][nc];
      if (cell === null) {
        liberties.add(key);
      } else if (cell === color && !visited.has(key)) {
        visited.add(key);
        stones.push({ r: nr, c: nc });
        stack.push({ r: nr, c: nc });
      }
    }
  }
  return { stones, liberties };
}

function simulatePlacement(board, r, c, color) {
  const size = board.length;
  if (r < 0 || r >= size || c < 0 || c >= size) return null;
  if (board[r][c] !== null) return null;

  const nextBoard = cloneBoard(board);
  nextBoard[r][c] = color;
  const opp = opponentOf(color);
  const capturedStones = [];
  const checkedOpp = new Set();

  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    const key = `${nr},${nc}`;
    if (nextBoard[nr][nc] !== opp || checkedOpp.has(key)) continue;
    const grp = getGroupAndLiberties(nextBoard, nr, nc);
    for (const st of grp.stones) checkedOpp.add(`${st.r},${st.c}`);
    if (grp.liberties.size === 0) {
      for (const st of grp.stones) {
        nextBoard[st.r][st.c] = null;
        capturedStones.push(st);
      }
    }
  }

  const selfGroup = getGroupAndLiberties(nextBoard, r, c);
  if (selfGroup.liberties.size === 0) {
    // 禁止自殺手
    return null;
  }

  // 簡單打劫判定：恰提對方一子，且己方新落子自身為單子僅剩 1 氣（即該提子處）
  let koPoint = null;
  if (capturedStones.length === 1 && selfGroup.stones.length === 1 && selfGroup.liberties.size === 1) {
    koPoint = { r: capturedStones[0].r, c: capturedStones[0].c };
  }

  return { nextBoard, capturedStones, selfGroup, koPoint };
}

export function getGoStatus(state) {
  if (!state) return 'ended';
  if (state.resigned || state.consecutivePasses >= 2) return 'ended';
  return 'playing';
}

export function isLegalGoMove(state, r, c) {
  if (!state || getGoStatus(state) !== 'playing') return false;
  if (state.koPoint && state.koPoint.r === r && state.koPoint.c === c) return false;
  return simulatePlacement(state.board, r, c, state.turn) !== null;
}

export function getLegalGoMoves(state) {
  if (!state || getGoStatus(state) !== 'playing') return [];
  const moves = [];
  for (let r = 0; r < state.size; r += 1) {
    for (let c = 0; c < state.size; c += 1) {
      if (state.board[r][c] === null && isLegalGoMove(state, r, c)) {
        moves.push({ r, c });
      }
    }
  }
  return moves;
}

export function applyGoMove(state, r, c) {
  if (!isLegalGoMove(state, r, c)) return null;
  const color = state.turn;
  const sim = simulatePlacement(state.board, r, c, color);
  if (!sim) return null;

  const capturedCount = sim.capturedStones.length;
  const captured = {
    b: state.captured.b + (color === 'b' ? capturedCount : 0),
    w: state.captured.w + (color === 'w' ? capturedCount : 0)
  };
  const moveEntry = {
    moveNum: state.moveHistory.length + 1,
    color,
    r,
    c,
    coord: goCoordLabel(r, c, state.size),
    pass: false,
    capturedCount
  };

  return {
    ...state,
    board: sim.nextBoard,
    turn: opponentOf(color),
    captured,
    koPoint: sim.koPoint,
    consecutivePasses: 0,
    lastMove: moveEntry,
    moveHistory: [...state.moveHistory, moveEntry]
  };
}

export function applyGoPass(state) {
  if (!state || getGoStatus(state) !== 'playing') return state;
  const color = state.turn;
  const moveEntry = {
    moveNum: state.moveHistory.length + 1,
    color,
    r: -1,
    c: -1,
    coord: '虛手',
    pass: true,
    capturedCount: 0
  };
  return {
    ...state,
    turn: opponentOf(color),
    koPoint: null,
    consecutivePasses: (state.consecutivePasses || 0) + 1,
    lastMove: moveEntry,
    moveHistory: [...state.moveHistory, moveEntry]
  };
}

export function applyGoResign(state, color = state?.turn || 'b') {
  if (!state || getGoStatus(state) !== 'playing') return state;
  return {
    ...state,
    resigned: color
  };
}

/** 中國規則數子法點目（棋子數＋完全包圍空點數，白方加貼目 komi） */
export function scoreGoBoard(state) {
  const { board, size, komi } = state;
  let blackStones = 0;
  let whiteStones = 0;
  let blackTerritory = 0;
  let whiteTerritory = 0;
  const territoryMap = Array.from({ length: size }, () => Array(size).fill(null));
  const visited = new Set();

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const v = board[r][c];
      if (v === 'b') { blackStones += 1; continue; }
      if (v === 'w') { whiteStones += 1; continue; }
      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      const region = [];
      const stack = [{ r, c }];
      visited.add(key);
      let touchesB = false;
      let touchesW = false;

      while (stack.length > 0) {
        const cur = stack.pop();
        region.push(cur);
        for (const [dr, dc] of DIRS) {
          const nr = cur.r + dr;
          const nc = cur.c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const nv = board[nr][nc];
          if (nv === 'b') touchesB = true;
          else if (nv === 'w') touchesW = true;
          else {
            const nk = `${nr},${nc}`;
            if (!visited.has(nk)) {
              visited.add(nk);
              stack.push({ r: nr, c: nc });
            }
          }
        }
      }

      if (touchesB && !touchesW) {
        blackTerritory += region.length;
        for (const pt of region) territoryMap[pt.r][pt.c] = 'b';
      } else if (touchesW && !touchesB) {
        whiteTerritory += region.length;
        for (const pt of region) territoryMap[pt.r][pt.c] = 'w';
      }
    }
  }

  const blackTotal = blackStones + blackTerritory;
  const whiteTotal = whiteStones + whiteTerritory + komi;
  let winner = blackTotal > whiteTotal ? 'b' : 'w';
  if (state.resigned) winner = opponentOf(state.resigned);
  const margin = Math.abs(Number((blackTotal - whiteTotal).toFixed(1)));

  return {
    blackStones,
    whiteStones,
    blackTerritory,
    whiteTerritory,
    blackTotal,
    whiteTotal,
    komi,
    winner,
    margin,
    territoryMap
  };
}

/** 判斷空點是否為己方真眼（AI 避免自填真眼） */
function isTrueFriendlyEye(board, r, c, color) {
  const size = board.length;
  if (board[r][c] !== null) return false;
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    if (board[nr][nc] !== color) return false;
  }
  // 檢查對角斜點：角／邊至少 0 敵子，中腹至多 1 敵子
  let diagOpp = 0;
  let diagTotal = 0;
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    diagTotal += 1;
    if (board[nr][nc] === opponentOf(color)) diagOpp += 1;
  }
  return diagTotal < 4 ? diagOpp === 0 : diagOpp <= 1;
}

function evaluateSingleMove(state, r, c, color) {
  const sim = simulatePlacement(state.board, r, c, color);
  if (!sim) return -9999;

  const opp = opponentOf(color);
  const size = state.size;
  let score = 0;

  // 1. 直接提子獎勵
  if (sim.capturedStones.length > 0) {
    score += 130 * sim.capturedStones.length;
  }

  // 2. 檢查原本是否救出己方叫吃（逃吃）
  const checkedSelfBefore = new Set();
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    if (state.board[nr][nc] !== color) continue;
    const key = `${nr},${nc}`;
    if (checkedSelfBefore.has(key)) continue;
    const grpBefore = getGroupAndLiberties(state.board, nr, nc);
    for (const st of grpBefore.stones) checkedSelfBefore.add(`${st.r},${st.c}`);
    if (grpBefore.liberties.size === 1 && sim.selfGroup.liberties.size >= 2) {
      score += 95 * grpBefore.stones.length + 18 * sim.selfGroup.liberties.size;
    }
  }

  // 3. 叫吃對方棋塊（對方氣數降為 1）或緊氣
  const checkedOppAfter = new Set();
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
    if (sim.nextBoard[nr][nc] !== opp) continue;
    const key = `${nr},${nc}`;
    if (checkedOppAfter.has(key)) continue;
    const grpAfter = getGroupAndLiberties(sim.nextBoard, nr, nc);
    for (const st of grpAfter.stones) checkedOppAfter.add(`${st.r},${st.c}`);
    if (grpAfter.liberties.size === 1) {
      score += 62 * grpAfter.stones.length;
    } else if (grpAfter.liberties.size === 2) {
      score += 14 * grpAfter.stones.length;
    }
  }

  // 4. 避免自陷叫吃（除非剛完成提子或打劫）
  if (sim.selfGroup.liberties.size === 1 && sim.capturedStones.length === 0) {
    score -= 78 + 20 * sim.selfGroup.stones.length;
  } else {
    score += Math.min(4, sim.selfGroup.liberties.size) * 4.5;
  }

  // 5. 開局星位、三四線實地與邊角平衡
  const isStar = GO_STAR_POINTS.some(([sr, sc]) => sr === r && sc === c);
  if (isStar && state.moveHistory.length < 18) score += 26;
  const distEdge = Math.min(r, c, size - 1 - r, size - 1 - c);
  if (distEdge === 2 || distEdge === 3) score += 11;
  else if (distEdge === 1) score += 4;
  else if (distEdge === 0) score -= 9;

  // 6. 靠近上一手（局部回應與貼身纏鬥）
  if (state.lastMove && !state.lastMove.pass) {
    const manhattan = Math.abs(state.lastMove.r - r) + Math.abs(state.lastMove.c - c);
    if (manhattan === 1) score += 12;
    else if (manhattan === 2) score += 14;
    else if (manhattan === 3) score += 6;
  }

  // 7. 避免自填真眼
  if (isTrueFriendlyEye(state.board, r, c, color)) {
    score -= 160;
  }

  return score;
}

/** 選取三階圍棋 AI 的落子或虛手（回傳 { r, c, pass: false } 或 { pass: true }） */
export function chooseGoAiMove(state, difficulty = 'normal') {
  if (!state || getGoStatus(state) !== 'playing') return { pass: true };
  const color = state.turn;
  const legal = getLegalGoMoves(state);
  if (legal.length === 0) return { pass: true };

  // 若對手剛虛手且我方實地已領先，優雅虛手進入終局收官
  if (state.consecutivePasses === 1 && state.moveHistory.length >= 16) {
    const curScore = scoreGoBoard(state);
    const myLead = color === 'w' ? (curScore.whiteTotal - curScore.blackTotal) : (curScore.blackTotal - curScore.whiteTotal);
    if (myLead > 1.5) return { pass: true };
  }

  const scored = legal
    .filter((mv) => !isTrueFriendlyEye(state.board, mv.r, mv.c, color))
    .map((mv) => ({
      ...mv,
      score: evaluateSingleMove(state, mv.r, mv.c, color)
    }))
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0 || scored[0].score < -35) {
    return { pass: true };
  }

  if (difficulty === 'easy') {
    const pool = scored.slice(0, Math.min(6, scored.length));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return { r: pick.r, c: pick.c, pass: false };
  }

  if (difficulty === 'hard') {
    // 進階二層前瞻：對前 12 個候選點評估對手最強反擊與實地變化
    const top = scored.slice(0, Math.min(12, scored.length));
    let best = top[0];
    let bestVal = -Infinity;
    for (const cand of top) {
      const afterMe = applyGoMove(state, cand.r, cand.c);
      if (!afterMe) continue;
      const oppMoves = getLegalGoMoves(afterMe);
      let worstReply = 0;
      for (const om of oppMoves) {
        if (isTrueFriendlyEye(afterMe.board, om.r, om.c, afterMe.turn)) continue;
        const rScore = evaluateSingleMove(afterMe, om.r, om.c, afterMe.turn);
        if (rScore > worstReply) worstReply = rScore;
      }
      const sc = scoreGoBoard(afterMe);
      const areaDiff = color === 'w' ? (sc.whiteTotal - sc.blackTotal) : (sc.blackTotal - sc.whiteTotal);
      const totalVal = cand.score + areaDiff * 3.5 - worstReply * 0.55;
      if (totalVal > bestVal) {
        bestVal = totalVal;
        best = cand;
      }
    }
    return { r: best.r, c: best.c, pass: false };
  }

  // normal 標準：前 3 候選帶微幅變化避免每局完全背譜
  const topNormal = scored.slice(0, Math.min(3, scored.length));
  const bestScore = topNormal[0].score;
  const near = topNormal.filter((x) => x.score >= bestScore - 6);
  const chosen = near[Math.floor(Math.random() * near.length)] || topNormal[0];
  return { r: chosen.r, c: chosen.c, pass: false };
}
