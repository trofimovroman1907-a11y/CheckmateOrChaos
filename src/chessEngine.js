// Ядро классических шахмат + магазин и одноразовые способности для CheckmateOrChaos

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const ABILITIES_CATALOG = {
  piano: {
    id: 'piano',
    name: 'Пианино',
    cost: 3,
    desc: 'Сбрось рояль на любую вражескую пешку и мгновенно размажь её (-1 заряд).',
  },
};

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function coordToAlg(r, c) {
  return `${FILES[c]}${8 - r}`;
}

export function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function opponent(color) {
  return color === 'w' ? 'b' : 'w';
}

export class ChessEngine {
  constructor() {
    this.abilitiesRegistry = new Map();
    for (const def of Object.values(ABILITIES_CATALOG)) {
      this.registerAbility(def.id, def);
    }
    this.reset();
  }

  reset() {
    this.board = this.createInitialBoard();
    this.turn = 'w';
    this.castling = { wK: true, wQ: true, bK: true, bQ: true };
    this.enPassant = null;
    this.halfMoveClock = 0;
    this.fullMoveNumber = 1;
    this.history = [];
    this.captured = { w: [], b: [] };
    this.lastMove = null;
    this.status = 'playing'; // playing | check | checkmate | stalemate | draw50
    this.winner = null;

    // Стартовый задел монет для теста магазина + инвентарь зарядов
    this.coins = { w: 3, b: 3 };
    this.inventory = { w: { piano: 0 }, b: { piano: 0 } };
  }

  createInitialBoard() {
    const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let c = 0; c < 8; c++) {
      board[0][c] = { type: back[c], color: 'b' };
      board[1][c] = { type: 'p', color: 'b' };
      board[6][c] = { type: 'p', color: 'w' };
      board[7][c] = { type: back[c], color: 'w' };
    }
    return board;
  }

  registerAbility(id, definition) {
    this.abilitiesRegistry.set(id, definition);
  }

  addCoins(color, amount) {
    this.coins[color] = Math.max(0, this.coins[color] + amount);
  }

  buyAbility(color, abilityId) {
    const def = this.abilitiesRegistry.get(abilityId);
    if (!def) return { ok: false, reason: 'unknown' };
    if (this.coins[color] < def.cost) return { ok: false, reason: 'funds' };
    this.coins[color] -= def.cost;
    this.inventory[color][abilityId] = (this.inventory[color][abilityId] || 0) + 1;
    return { ok: true };
  }

  canUsePianoOn(r, c, userColor = this.turn) {
    if (this.status === 'checkmate' || this.status === 'stalemate' || this.status === 'draw50') return false;
    if ((this.inventory[userColor]?.piano || 0) <= 0) return false;
    if (!inBounds(r, c)) return false;
    const cell = this.board[r][c];
    return Boolean(cell && cell.color === opponent(userColor) && cell.type === 'p');
  }

  usePianoOnPawn(r, c) {
    const color = this.turn;
    if (!this.canUsePianoOn(r, c, color)) return { ok: false, reason: 'invalid_target' };

    const snapshot = {
      board: cloneBoard(this.board),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null,
      halfMoveClock: this.halfMoveClock,
      fullMoveNumber: this.fullMoveNumber,
      captured: { w: [...this.captured.w], b: [...this.captured.b] },
      lastMove: this.lastMove ? { ...this.lastMove } : null,
      status: this.status,
      winner: this.winner,
      coins: { ...this.coins },
      inventory: { w: { ...this.inventory.w }, b: { ...this.inventory.b } },
      notation: `🎹x${coordToAlg(r, c)}`,
    };

    const target = this.board[r][c];
    this.board[r][c] = null;
    this.captured[color].push(target.type);
    this.inventory[color].piano -= 1;
    this.enPassant = null;
    this.halfMoveClock = 0;
    this.lastMove = { from: { r, c }, to: { r, c }, chaos: 'piano' };

    if (color === 'b') this.fullMoveNumber += 1;
    this.turn = opponent(color);
    this.updateStatus();

    this.history.push(snapshot);
    return { ok: true, target };
  }

  findKing(color, board = this.board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === color) return { r, c };
      }
    }
    return null;
  }

  isSquareAttacked(r, c, byColor, board = this.board) {
    const pawnRow = byColor === 'w' ? r + 1 : r - 1;
    for (const dc of [-1, 1]) {
      const pc = c + dc;
      if (inBounds(pawnRow, pc)) {
        const p = board[pawnRow][pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }

    const knightJumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightJumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'n') return true;
      }
    }

    const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of ortho) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diag) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc)) {
          const p = board[nr][nc];
          if (p && p.color === byColor && p.type === 'k') return true;
        }
      }
    }

    return false;
  }

  isInCheck(color, board = this.board) {
    const king = this.findKing(color, board);
    if (!king) return false;
    return this.isSquareAttacked(king.r, king.c, opponent(color), board);
  }

  generatePseudoMovesForPiece(r, c) {
    const piece = this.board[r][c];
    if (!piece) return [];
    const { type, color } = piece;
    const moves = [];

    const pushMove = (tr, tc, extra = {}) => {
      const target = this.board[tr][tc];
      moves.push({
        from: { r, c },
        to: { r: tr, c: tc },
        piece: type,
        color,
        captured: target ? target.type : extra.enPassant ? 'p' : null,
        ...extra,
      });
    };

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;
      const oneR = r + dir;

      if (inBounds(oneR, c) && !this.board[oneR][c]) {
        if (oneR === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n']) pushMove(oneR, c, { promotion: promo });
        } else {
          pushMove(oneR, c);
        }
        const twoR = r + dir * 2;
        if (r === startRow && inBounds(twoR, c) && !this.board[twoR][c]) {
          pushMove(twoR, c, { doublePawn: true });
        }
      }

      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (!inBounds(oneR, nc)) continue;
        const target = this.board[oneR][nc];
        if (target && target.color !== color) {
          if (oneR === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n']) pushMove(oneR, nc, { promotion: promo });
          } else {
            pushMove(oneR, nc);
          }
        } else if (this.enPassant && this.enPassant.r === oneR && this.enPassant.c === nc) {
          pushMove(oneR, nc, { enPassant: true });
        }
      }
    } else if (type === 'n') {
      const jumps = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of jumps) {
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && (!this.board[nr][nc] || this.board[nr][nc].color !== color)) {
          pushMove(nr, nc);
        }
      }
    } else if (type === 'b' || type === 'r' || type === 'q') {
      const dirs = [];
      if (type === 'b' || type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (type === 'r' || type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = this.board[nr][nc];
          if (!target) {
            pushMove(nr, nc);
          } else {
            if (target.color !== color) pushMove(nr, nc);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && (!this.board[nr][nc] || this.board[nr][nc].color !== color)) {
            pushMove(nr, nc);
          }
        }
      }

      const row = color === 'w' ? 7 : 0;
      const enemy = opponent(color);
      if (r === row && c === 4 && !this.isSquareAttacked(row, 4, enemy)) {
        const canK = color === 'w' ? this.castling.wK : this.castling.bK;
        if (canK && !this.board[row][5] && !this.board[row][6]) {
          const rook = this.board[row][7];
          if (rook && rook.type === 'r' && rook.color === color &&
              !this.isSquareAttacked(row, 5, enemy) && !this.isSquareAttacked(row, 6, enemy)) {
            pushMove(row, 6, { castle: 'K' });
          }
        }
        const canQ = color === 'w' ? this.castling.wQ : this.castling.bQ;
        if (canQ && !this.board[row][1] && !this.board[row][2] && !this.board[row][3]) {
          const rook = this.board[row][0];
          if (rook && rook.type === 'r' && rook.color === color &&
              !this.isSquareAttacked(row, 3, enemy) && !this.isSquareAttacked(row, 2, enemy)) {
            pushMove(row, 2, { castle: 'Q' });
          }
        }
      }
    }

    return moves;
  }

  applyMoveToBoard(board, move) {
    const next = cloneBoard(board);
    const moving = next[move.from.r][move.from.c];
    next[move.from.r][move.from.c] = null;

    if (move.enPassant) next[move.from.r][move.to.c] = null;

    if (move.castle === 'K') {
      const row = move.from.r;
      next[row][5] = next[row][7];
      next[row][7] = null;
    } else if (move.castle === 'Q') {
      const row = move.from.r;
      next[row][3] = next[row][0];
      next[row][0] = null;
    }

    next[move.to.r][move.to.c] = move.promotion
      ? { type: move.promotion, color: moving.color }
      : moving;

    return next;
  }

  getLegalMovesForSquare(r, c) {
    const piece = this.board[r][c];
    if (!piece || piece.color !== this.turn) return [];
    const pseudo = this.generatePseudoMovesForPiece(r, c);
    return pseudo.filter((move) => {
      const nextBoard = this.applyMoveToBoard(this.board, move);
      return !this.isInCheck(this.turn, nextBoard);
    });
  }

  getAllLegalMoves(color = this.turn) {
    const savedTurn = this.turn;
    this.turn = color;
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === color) all.push(...this.getLegalMovesForSquare(r, c));
      }
    }
    this.turn = savedTurn;
    return all;
  }

  formatNotation(move) {
    if (move.castle === 'K') return 'O-O';
    if (move.castle === 'Q') return 'O-O-O';
    const p = move.piece === 'p' ? '' : move.piece.toUpperCase();
    const cap = move.captured ? 'x' : '';
    const fromFile = move.piece === 'p' && move.captured ? FILES[move.from.c] : '';
    const to = coordToAlg(move.to.r, move.to.c);
    const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    return `${p}${fromFile}${cap}${to}${promo}`;
  }

  makeMove(move) {
    const snapshot = {
      board: cloneBoard(this.board),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null,
      halfMoveClock: this.halfMoveClock,
      fullMoveNumber: this.fullMoveNumber,
      captured: { w: [...this.captured.w], b: [...this.captured.b] },
      lastMove: this.lastMove ? { ...this.lastMove } : null,
      status: this.status,
      winner: this.winner,
      coins: { ...this.coins },
      inventory: { w: { ...this.inventory.w }, b: { ...this.inventory.b } },
      notation: '',
    };

    this.board = this.applyMoveToBoard(this.board, move);

    if (move.captured) {
      this.captured[this.turn].push(move.captured);
      this.addCoins(this.turn, PIECE_VALUES[move.captured] || 1);
    }

    if (move.piece === 'k') {
      if (this.turn === 'w') { this.castling.wK = false; this.castling.wQ = false; }
      else { this.castling.bK = false; this.castling.bQ = false; }
    }
    if (move.from.r === 7 && move.from.c === 0 || move.to.r === 7 && move.to.c === 0) this.castling.wQ = false;
    if (move.from.r === 7 && move.from.c === 7 || move.to.r === 7 && move.to.c === 7) this.castling.wK = false;
    if (move.from.r === 0 && move.from.c === 0 || move.to.r === 0 && move.to.c === 0) this.castling.bQ = false;
    if (move.from.r === 0 && move.from.c === 7 || move.to.r === 0 && move.to.c === 7) this.castling.bK = false;

    if (move.doublePawn) {
      const dir = this.turn === 'w' ? -1 : 1;
      this.enPassant = { r: move.from.r + dir, c: move.from.c };
    } else {
      this.enPassant = null;
    }

    this.halfMoveClock = move.piece === 'p' || move.captured ? 0 : this.halfMoveClock + 1;
    if (this.turn === 'b') this.fullMoveNumber += 1;

    this.lastMove = { from: move.from, to: move.to };
    let notation = this.formatNotation(move);

    const mover = this.turn;
    this.turn = opponent(this.turn);
    this.updateStatus();

    if (this.status === 'checkmate') notation += '#';
    else if (this.status === 'check') {
      notation += '+';
      this.addCoins(mover, 1);
    }

    snapshot.notation = notation;
    this.history.push(snapshot);
    return snapshot;
  }

  updateStatus() {
    const inCheck = this.isInCheck(this.turn);
    const legalMoves = this.getAllLegalMoves(this.turn);
    if (legalMoves.length === 0) {
      if (inCheck) {
        this.status = 'checkmate';
        this.winner = opponent(this.turn);
      } else {
        this.status = 'stalemate';
        this.winner = null;
      }
    } else if (this.halfMoveClock >= 100) {
      this.status = 'draw50';
      this.winner = null;
    } else if (inCheck) {
      this.status = 'check';
      this.winner = null;
    } else {
      this.status = 'playing';
      this.winner = null;
    }
  }

  undo() {
    const last = this.history.pop();
    if (!last) return false;
    this.board = last.board;
    this.turn = last.turn;
    this.castling = last.castling;
    this.enPassant = last.enPassant;
    this.halfMoveClock = last.halfMoveClock;
    this.fullMoveNumber = last.fullMoveNumber;
    this.captured = last.captured;
    this.lastMove = last.lastMove;
    this.status = last.status;
    this.winner = last.winner;
    this.coins = last.coins;
    this.inventory = last.inventory;
    return true;
  }
}
