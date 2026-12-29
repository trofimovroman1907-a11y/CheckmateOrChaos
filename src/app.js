import { ChessEngine, FILES } from './chessEngine.js';
import { getPieceSVG } from './pieces.js';

const BOARD_THEMES = [
  { id: 'wood', name: 'Классическое дерево', light: '#f0d9b5', dark: '#b58863', frame: '#5c4033' },
  { id: 'emerald', name: 'Изумруд', light: '#eeeed2', dark: '#769656', frame: '#3b4d2b' },
  { id: 'royal', name: 'Королевский синий', light: '#dee3e6', dark: '#5e7e9b', frame: '#2c3e50' },
  { id: 'terracotta', name: 'Терракота', light: '#f7e5d2', dark: '#c96f4b', frame: '#5a2d1d' },
  { id: 'slate', name: 'Графит', light: '#e5e7eb', dark: '#64748b', frame: '#1e293b' },
];

const engine = new ChessEngine();

let selected = null; // { r, c }
let legalMoves = [];
let flipped = false;
let pendingPromotion = null;

const boardEl = document.getElementById('board');
const statusBanner = document.getElementById('status-banner');
const moveListEl = document.getElementById('move-list');
const capWhiteEl = document.getElementById('captured-by-white');
const capBlackEl = document.getElementById('captured-by-black');
const turnWhiteEl = document.getElementById('turn-white');
const turnBlackEl = document.getElementById('turn-black');
const coinsWhiteEl = document.getElementById('coins-white');
const coinsBlackEl = document.getElementById('coins-black');
const themeGridEl = document.getElementById('theme-grid');
const promoModal = document.getElementById('promotion-modal');
const promoChoices = document.getElementById('promotion-choices');
const abilitySlotList = document.getElementById('ability-slot-list');

function applyTheme(themeId) {
  const theme = BOARD_THEMES.find((t) => t.id === themeId) || BOARD_THEMES[0];
  document.documentElement.style.setProperty('--board-light', theme.light);
  document.documentElement.style.setProperty('--board-dark', theme.dark);
  document.documentElement.style.setProperty('--board-frame', theme.frame);
  localStorage.setItem('coc_board_theme', theme.id);
  for (const btn of themeGridEl.querySelectorAll('.theme-btn')) {
    btn.classList.toggle('active', btn.dataset.theme === theme.id);
  }
}

function initThemes() {
  themeGridEl.innerHTML = '';
  const saved = localStorage.getItem('coc_board_theme') || 'wood';
  for (const t of BOARD_THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-btn';
    btn.title = t.name;
    btn.dataset.theme = t.id;
    btn.innerHTML = `
      <span style="background:${t.light}"></span>
      <span style="background:${t.dark}"></span>
      <span style="background:${t.dark}"></span>
      <span style="background:${t.light}"></span>
    `;
    btn.addEventListener('click', () => applyTheme(t.id));
    themeGridEl.appendChild(btn);
  }
  applyTheme(saved);
}

function initAbilitySlots() {
  abilitySlotList.innerHTML = ['Слот 1', 'Слот 2', 'Слот 3']
    .map((label) => `<div class="ability-slot">${label}</div>`)
    .join('');
}

function renderBoard() {
  boardEl.innerHTML = '';
  const checkedKing = engine.status === 'check' || engine.status === 'checkmate'
    ? engine.findKing(engine.turn)
    : null;

  for (let vi = 0; vi < 8; vi++) {
    for (let vj = 0; vj < 8; vj++) {
      const r = flipped ? 7 - vi : vi;
      const c = flipped ? 7 - vj : vj;
      const sq = document.createElement('div');
      const isLight = (r + c) % 2 === 0;
      sq.className = `square ${isLight ? 'light' : 'dark'}`;
      sq.dataset.r = r;
      sq.dataset.c = c;

      if (engine.lastMove) {
        const lm = engine.lastMove;
        if ((lm.from.r === r && lm.from.c === c) || (lm.to.r === r && lm.to.c === c)) {
          sq.classList.add('last-move');
        }
      }

      if (selected && selected.r === r && selected.c === c) {
        sq.classList.add('selected');
      }

      if (checkedKing && checkedKing.r === r && checkedKing.c === c) {
        sq.classList.add('in-check');
      }

      if (vj === 0) {
        const rankEl = document.createElement('span');
        rankEl.className = 'coord rank';
        rankEl.textContent = String(8 - r);
        sq.appendChild(rankEl);
      }
      if (vi === 7) {
        const fileEl = document.createElement('span');
        fileEl.className = 'coord file';
        fileEl.textContent = FILES[c];
        sq.appendChild(fileEl);
      }

      const piece = engine.board[r][c];
      if (piece) {
        const wrap = document.createElement('div');
        wrap.className = 'piece-wrap';
        wrap.innerHTML = getPieceSVG(piece.type, piece.color);
        sq.appendChild(wrap);
      }

      const targetMoves = legalMoves.filter((m) => m.to.r === r && m.to.c === c);
      if (targetMoves.length > 0) {
        const marker = document.createElement('div');
        const hasCapture = Boolean(piece || targetMoves.some((m) => m.enPassant));
        marker.className = hasCapture ? 'capture-ring' : 'move-dot';
        sq.appendChild(marker);
      }

      sq.addEventListener('click', () => handleSquareClick(r, c));
      boardEl.appendChild(sq);
    }
  }
}

function handleSquareClick(r, c) {
  if (engine.status === 'checkmate' || engine.status === 'stalemate' || pendingPromotion) return;

  const matching = legalMoves.filter((m) => m.to.r === r && m.to.c === c);
  if (matching.length > 0) {
    const promos = matching.filter((m) => m.promotion);
    if (promos.length > 0) {
      openPromotionModal(promos);
      return;
    }
    executeMove(matching[0]);
    return;
  }

  const piece = engine.board[r][c];
  if (piece && piece.color === engine.turn) {
    if (selected && selected.r === r && selected.c === c) {
      selected = null;
      legalMoves = [];
    } else {
      selected = { r, c };
      legalMoves = engine.getLegalMovesForSquare(r, c);
    }
    renderBoard();
  } else {
    selected = null;
    legalMoves = [];
    renderBoard();
  }
}

function openPromotionModal(promoMoves) {
  pendingPromotion = promoMoves;
  promoChoices.innerHTML = '';
  for (const m of promoMoves) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-btn';
    btn.innerHTML = getPieceSVG(m.promotion, m.color);
    btn.addEventListener('click', () => {
      promoModal.classList.add('hidden');
      pendingPromotion = null;
      executeMove(m);
    });
    promoChoices.appendChild(btn);
  }
  promoModal.classList.remove('hidden');
}

function executeMove(move) {
  engine.makeMove(move);
  selected = null;
  legalMoves = [];
  renderAll();
}

function renderHUD() {
  turnWhiteEl.classList.toggle('active', engine.turn === 'w' && engine.status !== 'checkmate' && engine.status !== 'stalemate');
  turnBlackEl.classList.toggle('active', engine.turn === 'b' && engine.status !== 'checkmate' && engine.status !== 'stalemate');
  coinsWhiteEl.textContent = engine.coins.w;
  coinsBlackEl.textContent = engine.coins.b;

  capWhiteEl.innerHTML = engine.captured.w.map((t) => getPieceSVG(t, 'b')).join('');
  capBlackEl.innerHTML = engine.captured.b.map((t) => getPieceSVG(t, 'w')).join('');

  moveListEl.innerHTML = '';
  for (let i = 0; i < engine.history.length; i += 2) {
    const num = document.createElement('div');
    num.className = 'move-num';
    num.textContent = `${Math.floor(i / 2) + 1}.`;
    const wCell = document.createElement('div');
    wCell.className = 'move-cell';
    wCell.textContent = engine.history[i].notation;
    const bCell = document.createElement('div');
    bCell.className = 'move-cell';
    bCell.textContent = engine.history[i + 1] ? engine.history[i + 1].notation : '';
    moveListEl.append(num, wCell, bCell);
  }
  moveListEl.scrollTop = moveListEl.scrollHeight;

  if (engine.status === 'checkmate') {
    const winName = engine.winner === 'w' ? 'Белые' : 'Чёрные';
    statusBanner.textContent = `Мат! Победили ${winName}`;
    statusBanner.classList.remove('hidden');
  } else if (engine.status === 'stalemate') {
    statusBanner.textContent = 'Пат! Ничья';
    statusBanner.classList.remove('hidden');
  } else {
    statusBanner.classList.add('hidden');
  }
}

function renderAll() {
  renderBoard();
  renderHUD();
}

document.getElementById('btn-new-game').addEventListener('click', () => {
  engine.reset();
  selected = null;
  legalMoves = [];
  renderAll();
});

document.getElementById('btn-undo').addEventListener('click', () => {
  if (engine.undo()) {
    selected = null;
    legalMoves = [];
    renderAll();
  }
});

document.getElementById('btn-flip').addEventListener('click', () => {
  flipped = !flipped;
  renderBoard();
});

initThemes();
initAbilitySlots();
renderAll();
