/**
 * 純 ESM 西洋棋核心引擎與 Alpha-Beta AI（無 DOM 相依，可供瀏覽器與 Node 單元測試共用）
 */

export const PIECE_GLYPHS = Object.freeze({
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
});

const PIECE_VALUES = Object.freeze({
  P: 100,
  N: 320,
  B: 330,
  R: 500,
  Q: 900,
  K: 20000,
});

// 白方視角位置加分表（黑方以垂直鏡像 7 - r 查表）
const PAWN_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 27, 27, 10,  5,  5],
  [0,  0,  0, 24, 24,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-22,-22, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0],
];

const KNIGHT_PST = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-30,  5, 12, 16, 16, 12,  5,-30],
  [-30,  0, 16, 22, 22, 16,  0,-30],
  [-30,  5, 16, 22, 22, 16,  5,-30],
  [-30,  0, 12, 16, 16, 12,  0,-30],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50],
];

const BISHOP_PST = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  6, 12, 12,  6,  0,-10],
  [-10,  6,  6, 12, 12,  6,  6,-10],
  [-10,  0, 12, 12, 12, 12,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  6,  0,  0,  0,  0,  6,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20],
];

const ROOK_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [6, 12, 12, 12, 12, 12, 12,  6],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  6,  6,  0,  0,  0],
];

const QUEEN_PST = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,   0,  5,  5,  5,  5,  0, -5],
  [0,    0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20],
];

const KING_PST = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20,  20,  0,  0,  0,  0, 20, 20],
  [20,  30, 10,  0,  0, 10, 30, 20],
];

const PST_MAP = Object.freeze({
  P: PAWN_PST,
  N: KNIGHT_PST,
  B: BISHOP_PST,
  R: ROOK_PST,
  Q: QUEEN_PST,
  K: KING_PST,
});

const KNIGHT_DIRS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const KING_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function enemyOf(color) {
  return color === 'w' ? 'b' : 'w';
}

export function sqToAlgebraic(r, c) {
  const file = String.fromCharCode(97 + c);
  const rank = String(8 - r);
  return `${file}${rank}`;
}

export function createInitialChessState() {
  return {
    board: [
      ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
      ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
      ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR'],
    ],
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    captured: { w: [], b: [] },
    moveHistory: [],
    lastMove: null,
  };
}

export function cloneState(state) {
  return {
    board: state.board.map((row) => row.slice()),
    turn: state.turn,
    castling: { ...state.castling },
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    halfMoveClock: state.halfMoveClock || 0,
    fullMoveNumber: state.fullMoveNumber || 1,
    captured: {
      w: (state.captured?.w || []).slice(),
      b: (state.captured?.b || []).slice(),
    },
    moveHistory: (state.moveHistory || []).map((m) => ({
      ...m,
      from: m.from ? { ...m.from } : undefined,
      to: m.to ? { ...m.to } : undefined,
    })),
    lastMove: state.lastMove
      ? { from: { ...state.lastMove.from }, to: { ...state.lastMove.to } }
      : null,
  };
}

function findKing(board, color) {
  const target = `${color}K`;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (board[r][c] === target) return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(board, r, c, byColor) {
  // 兵的斜向攻擊（由目標反推攻擊來源列）
  const pawnDir = byColor === 'w' ? 1 : -1;
  const pawnPiece = `${byColor}P`;
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (inBounds(pr, pc) && board[pr][pc] === pawnPiece) return true;
  }

  // 騎士攻擊
  const knightPiece = `${byColor}N`;
  for (const [dr, dc] of KNIGHT_DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] === knightPiece) return true;
  }

  // 主教與皇后對角線射線
  const bishopPiece = `${byColor}B`;
  const queenPiece = `${byColor}Q`;
  for (const [dr, dc] of BISHOP_DIRS) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p === bishopPiece || p === queenPiece) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // 城堡與皇后直線射線
  const rookPiece = `${byColor}R`;
  for (const [dr, dc] of ROOK_DIRS) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p === rookPiece || p === queenPiece) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // 國王鄰格
  const kingPiece = `${byColor}K`;
  for (const [dr, dc] of KING_DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc) && board[nr][nc] === kingPiece) return true;
  }

  return false;
}

export function isInCheck(state, color = state.turn) {
  const kingPos = findKing(state.board, color);
  if (!kingPos) return false;
  return isSquareAttacked(state.board, kingPos.r, kingPos.c, enemyOf(color));
}

function getPseudoMovesForPiece(state, r, c) {
  const board = state.board;
  const piece = board[r]?.[c];
  if (!piece) return [];

  const color = piece[0];
  const type = piece[1];
  const opp = enemyOf(color);
  const moves = [];

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    // 前進一步與起步兩步
    const r1 = r + dir;
    if (inBounds(r1, c) && !board[r1][c]) {
      moves.push({
        from: { r, c },
        to: { r: r1, c },
        promotion: r1 === promoRow ? 'Q' : null,
      });
      const r2 = r + dir * 2;
      if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
        moves.push({
          from: { r, c },
          to: { r: r2, c },
          doublePush: true,
        });
      }
    }

    // 斜吃與吃過路兵
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const target = board[r1][nc];
      if (target && target[0] === opp) {
        moves.push({
          from: { r, c },
          to: { r: r1, c: nc },
          capturedPiece: target,
          promotion: r1 === promoRow ? 'Q' : null,
        });
      } else if (state.enPassant && state.enPassant.r === r1 && state.enPassant.c === nc) {
        const epVictim = board[r][nc];
        if (epVictim === `${opp}P`) {
          moves.push({
            from: { r, c },
            to: { r: r1, c: nc },
            enPassant: true,
            capturedPiece: epVictim,
          });
        }
      }
    }
    return moves;
  }

  if (type === 'N') {
    for (const [dr, dc] of KNIGHT_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target[0] === opp) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc }, capturedPiece: target || null });
      }
    }
    return moves;
  }

  if (type === 'B' || type === 'R' || type === 'Q') {
    const dirs = type === 'B' ? BISHOP_DIRS : type === 'R' ? ROOK_DIRS : KING_DIRS;
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, capturedPiece: null });
        } else {
          if (target[0] === opp) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, capturedPiece: target });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return moves;
  }

  if (type === 'K') {
    for (const [dr, dc] of KING_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target[0] === opp) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc }, capturedPiece: target || null });
      }
    }

    // 王車易位（起手位置、路徑清空且王與途經格皆不受將）
    const homeRow = color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
      const kRight = color === 'w' ? state.castling?.wK : state.castling?.bK;
      if (
        kRight &&
        board[homeRow][7] === `${color}R` &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        !isSquareAttacked(board, homeRow, 5, opp) &&
        !isSquareAttacked(board, homeRow, 6, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, castling: 'K' });
      }
      const qRight = color === 'w' ? state.castling?.wQ : state.castling?.bQ;
      if (
        qRight &&
        board[homeRow][0] === `${color}R` &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        !isSquareAttacked(board, homeRow, 3, opp) &&
        !isSquareAttacked(board, homeRow, 2, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, castling: 'Q' });
      }
    }
  }

  return moves;
}

function applyRawMoveToBoard(state, move) {
  const next = cloneState(state);
  const { from, to } = move;
  const piece = next.board[from.r][from.c];
  if (!piece) return next;

  const color = piece[0];
  const type = piece[1];
  const opp = enemyOf(color);

  // 若呼叫端只傳入 { from, to }，自動補齊特別走法標記
  const isCastlingK = move.castling === 'K' || (type === 'K' && to.c - from.c === 2);
  const isCastlingQ = move.castling === 'Q' || (type === 'K' && from.c - to.c === 2);
  const isEnPassant = Boolean(
    move.enPassant ||
    (type === 'P' && from.c !== to.c && !next.board[to.r][to.c] && state.enPassant?.r === to.r && state.enPassant?.c === to.c)
  );
  const promoTarget =
    type === 'P' && (to.r === 0 || to.r === 7)
      ? (move.promotion || 'Q')
      : null;

  let capturedPiece = next.board[to.r][to.c];
  next.board[from.r][from.c] = null;

  if (isEnPassant) {
    capturedPiece = next.board[from.r][to.c];
    next.board[from.r][to.c] = null;
  }

  next.board[to.r][to.c] = promoTarget ? `${color}${promoTarget}` : piece;

  // 執行易位對應的城堡位移
  if (isCastlingK) {
    next.board[from.r][5] = next.board[from.r][7];
    next.board[from.r][7] = null;
  } else if (isCastlingQ) {
    next.board[from.r][3] = next.board[from.r][0];
    next.board[from.r][0] = null;
  }

  // 更新王車易位權限（包含王／車移動，或角落城堡被吃）
  if (type === 'K') {
    if (color === 'w') {
      next.castling.wK = false;
      next.castling.wQ = false;
    } else {
      next.castling.bK = false;
      next.castling.bQ = false;
    }
  } else if (type === 'R') {
    if (from.r === 7 && from.c === 7) next.castling.wK = false;
    if (from.r === 7 && from.c === 0) next.castling.wQ = false;
    if (from.r === 0 && from.c === 7) next.castling.bK = false;
    if (from.r === 0 && from.c === 0) next.castling.bQ = false;
  }
  if (to.r === 7 && to.c === 7) next.castling.wK = false;
  if (to.r === 7 && to.c === 0) next.castling.wQ = false;
  if (to.r === 0 && to.c === 7) next.castling.bK = false;
  if (to.r === 0 && to.c === 0) next.castling.bQ = false;

  // 更新過路兵目標格
  if (type === 'P' && Math.abs(to.r - from.r) === 2) {
    next.enPassant = { r: (from.r + to.r) / 2, c: from.c };
  } else {
    next.enPassant = null;
  }

  if (capturedPiece) {
    next.captured[color].push(capturedPiece);
  }

  next.halfMoveClock = type === 'P' || capturedPiece ? 0 : (state.halfMoveClock || 0) + 1;
  if (color === 'b') {
    next.fullMoveNumber = (state.fullMoveNumber || 1) + 1;
  }
  next.turn = opp;
  next.lastMove = { from: { ...from }, to: { ...to } };

  const sanBase = isCastlingK
    ? 'O-O'
    : isCastlingQ
      ? 'O-O-O'
      : `${type === 'P' ? (capturedPiece ? sqToAlgebraic(from.r, from.c)[0] : '') : type}${capturedPiece ? 'x' : ''}${sqToAlgebraic(to.r, to.c)}${promoTarget ? `=${promoTarget}` : ''}`;

  next.moveHistory.push({
    from: { ...from },
    to: { ...to },
    piece,
    capturedPiece: capturedPiece || null,
    promotion: promoTarget,
    castling: isCastlingK ? 'K' : isCastlingQ ? 'Q' : null,
    enPassant: isEnPassant,
    san: sanBase,
  });

  return next;
}

export function getLegalMoves(state, r, c) {
  const piece = state.board[r]?.[c];
  if (!piece || piece[0] !== state.turn) return [];

  const color = piece[0];
  const pseudo = getPseudoMovesForPiece(state, r, c);
  const legal = [];

  for (const mv of pseudo) {
    const next = applyRawMoveToBoard(state, mv);
    if (!isInCheck(next, color)) {
      legal.push(mv);
    }
  }
  return legal;
}

export function getAllLegalMoves(state, color = state.turn) {
  const savedTurn = state.turn;
  const viewState = color === savedTurn ? state : { ...state, turn: color };
  const moves = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = viewState.board[r][c];
      if (p && p[0] === color) {
        moves.push(...getLegalMoves(viewState, r, c));
      }
    }
  }
  return moves;
}

export function applyMove(state, move) {
  const next = applyRawMoveToBoard(state, move);
  const lastIdx = next.moveHistory.length - 1;
  if (lastIdx >= 0) {
    const status = getGameStatus(next);
    if (status === 'checkmate') {
      next.moveHistory[lastIdx].san += '#';
    } else if (status === 'check') {
      next.moveHistory[lastIdx].san += '+';
    }
  }
  return next;
}

function hasInsufficientMaterial(board) {
  const minorOrMajor = { w: [], b: [] };
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p || p[1] === 'K') continue;
      if (p[1] === 'P' || p[1] === 'R' || p[1] === 'Q') return false;
      minorOrMajor[p[0]].push({ type: p[1], squareColor: (r + c) % 2 });
    }
  }
  const wCount = minorOrMajor.w.length;
  const bCount = minorOrMajor.b.length;
  if (wCount === 0 && bCount === 0) return true;
  if ((wCount === 1 && bCount === 0) || (wCount === 0 && bCount === 1)) return true;
  if (
    wCount === 1 &&
    bCount === 1 &&
    minorOrMajor.w[0].type === 'B' &&
    minorOrMajor.b[0].type === 'B' &&
    minorOrMajor.w[0].squareColor === minorOrMajor.b[0].squareColor
  ) {
    return true;
  }
  return false;
}

export function getGameStatus(state) {
  if (hasInsufficientMaterial(state.board)) return 'draw_material';
  const legal = getAllLegalMoves(state, state.turn);
  const check = isInCheck(state, state.turn);
  if (legal.length === 0) {
    return check ? 'checkmate' : 'stalemate';
  }
  return check ? 'check' : 'playing';
}

function evaluateBoard(state) {
  // 以白方為正值、黑方為負值計算局勢分數
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = state.board[r][c];
      if (!p) continue;
      const color = p[0];
      const type = p[1];
      const val = PIECE_VALUES[type] || 0;
      const pst = PST_MAP[type];
      const posBonus = pst ? pst[color === 'w' ? r : 7 - r][c] : 0;
      score += color === 'w' ? (val + posBonus) : -(val + posBonus);
    }
  }
  return score;
}

function scoreMoveOrder(state, move) {
  let s = 0;
  const moving = state.board[move.from.r]?.[move.from.c];
  const target = move.capturedPiece || state.board[move.to.r]?.[move.to.c];
  if (target) {
    // MVV-LVA：優先搜尋以小博大的吃子走法以加速 Alpha-Beta 剪枝
    s += (PIECE_VALUES[target[1]] || 0) * 10 - (PIECE_VALUES[moving?.[1]] || 0);
  }
  if (move.promotion) s += 850;
  if (move.castling) s += 45;
  // 中心格偏好
  if (move.to.r >= 2 && move.to.r <= 5 && move.to.c >= 2 && move.to.c <= 5) {
    s += 12;
  }
  return s;
}

function alphaBeta(state, depth, alpha, beta, maximizingPlayer) {
  const status = getGameStatus(state);
  if (status === 'checkmate') {
    // 加入深度懲罰，鼓勵最快將死與最慢被殺
    return state.turn === 'w' ? -100000 - depth * 100 : 100000 + depth * 100;
  }
  if (status === 'stalemate' || status === 'draw_material') {
    return 0;
  }
  if (depth <= 0) {
    return evaluateBoard(state);
  }

  const moves = getAllLegalMoves(state, state.turn).sort(
    (a, b) => scoreMoveOrder(state, b) - scoreMoveOrder(state, a)
  );

  if (maximizingPlayer) {
    let best = -Infinity;
    for (const mv of moves) {
      const next = applyRawMoveToBoard(state, mv);
      const val = alphaBeta(next, depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const mv of moves) {
    const next = applyRawMoveToBoard(state, mv);
    const val = alphaBeta(next, depth - 1, alpha, beta, true);
    if (val < best) best = val;
    if (val < beta) beta = val;
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseAiMove(state, difficulty = 'normal') {
  const legal = getAllLegalMoves(state, state.turn);
  if (!legal.length) return null;

  const isWhite = state.turn === 'w';
  const depth = difficulty === 'hard' ? 3 : difficulty === 'easy' ? 1 : 2;
  const ordered = legal
    .slice()
    .sort((a, b) => scoreMoveOrder(state, b) - scoreMoveOrder(state, a));

  const isOpeningBookJitter = difficulty === 'normal' && (state.moveHistory?.length || 0) < 2;
  const scored = [];
  let alpha = -Infinity;
  let beta = Infinity;

  for (const mv of ordered) {
    const next = applyRawMoveToBoard(state, mv);
    const val = alphaBeta(
      next,
      depth - 1,
      isOpeningBookJitter ? -Infinity : alpha,
      isOpeningBookJitter ? Infinity : beta,
      !isWhite,
    );
    scored.push({ move: mv, val });
    if (!isOpeningBookJitter) {
      if (isWhite && val > alpha) alpha = val;
      if (!isWhite && val < beta) beta = val;
    }
  }

  scored.sort((a, b) => (isWhite ? b.val - a.val : a.val - b.val));

  if (difficulty === 'easy') {
    const topSlice = scored.slice(0, Math.min(3, scored.length));
    return topSlice[Math.floor(Math.random() * topSlice.length)].move;
  }

  if (isOpeningBookJitter) {
    const topVal = scored[0].val;
    const nearBest = scored.filter((item) => Math.abs(item.val - topVal) <= 8);
    return nearBest[Math.floor(Math.random() * nearBest.length)].move;
  }

  return scored[0].move;
}
