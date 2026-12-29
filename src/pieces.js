// Кастомные объёмные SVG-фигуры для CheckmateOrChaos
// Градиенты, блики, чёткий силуэт и уникальные ID для безопасного рендера.

const PALETTES = {
  w: {
    top: '#fffdf7',
    mid: '#f0e5d1',
    bot: '#cbb692',
    stroke: '#4a3728',
    accent: '#d97706',
    shine: '#ffffff',
  },
  b: {
    top: '#52606d',
    mid: '#2b333c',
    bot: '#14181d',
    stroke: '#0b0d10',
    accent: '#f59e0b',
    shine: '#9aa5b1',
  },
};

let gradSeq = 0;

function defs(id, p) {
  return `
    <defs>
      <linearGradient id="g-${id}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.top}"/>
        <stop offset="55%" stop-color="${p.mid}"/>
        <stop offset="100%" stop-color="${p.bot}"/>
      </linearGradient>
      <linearGradient id="s-${id}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.shine}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${p.shine}" stop-opacity="0"/>
      </linearGradient>
    </defs>`;
}

export function getPieceSVG(type, color) {
  const p = PALETTES[color];
  const id = `${type}-${color}-${++gradSeq}`;
  const d = defs(id, p);
  const fill = `url(#g-${id})`;
  const st = p.stroke;

  const shapes = {
    p: `
      <ellipse cx="50" cy="84" rx="26" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M30 82 C32 66 38 56 38 46 H62 C62 56 68 66 70 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="35" y="42" width="30" height="7" rx="3.5" fill="${fill}" stroke="${st}" stroke-width="3"/>
      <circle cx="50" cy="28" r="14" fill="${fill}" stroke="${st}" stroke-width="3.2"/>
      <path d="M43 22 A8 8 0 0 1 55 19" fill="none" stroke="url(#s-${id})" stroke-width="3.5" stroke-linecap="round"/>`,
    r: `
      <ellipse cx="50" cy="84" rx="28" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M28 82 L33 44 H67 L72 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M24 38 L28 45 H72 L76 38 Z" fill="${fill}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 38 V20 H35 V28 H44 V20 H56 V28 H65 V20 H76 V38 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="39" y="53" width="22" height="5" rx="2.5" fill="${p.accent}" opacity="0.85"/>
      <path d="M36 48 L33 75" stroke="url(#s-${id})" stroke-width="3.5" stroke-linecap="round"/>`,
    n: `
      <ellipse cx="50" cy="84" rx="28" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M26 82 C26 66 36 56 36 44 L24 41 C22 33 27 25 36 22 L39 14 L48 20 C62 21 73 33 73 50 C73 63 68 72 72 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M52 24 C63 29 67 42 66 56" fill="none" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="39" cy="30" r="3.2" fill="${st}"/>
      <path d="M33 49 C38 43 44 43 48 48" fill="none" stroke="${st}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M42 22 C52 22 60 28 63 36" fill="none" stroke="url(#s-${id})" stroke-width="3" stroke-linecap="round"/>`,
    b: `
      <ellipse cx="50" cy="84" rx="28" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M30 82 L36 54 H64 L70 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M50 18 C67 30 68 48 59 56 H41 C32 48 33 30 50 18 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="50" cy="15" r="5.5" fill="${p.accent}" stroke="${st}" stroke-width="2.8"/>
      <path d="M50 28 L57 42" stroke="${st}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M41 51 C37 44 39 33 47 25" fill="none" stroke="url(#s-${id})" stroke-width="3" stroke-linecap="round"/>`,
    q: `
      <ellipse cx="50" cy="84" rx="30" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M26 82 L32 54 H68 L74 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M32 54 L18 28 L35 42 L50 18 L65 42 L82 28 L68 54 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="18" cy="25" r="4.5" fill="${p.accent}" stroke="${st}" stroke-width="2.5"/>
      <circle cx="50" cy="15" r="5.2" fill="${p.accent}" stroke="${st}" stroke-width="2.5"/>
      <circle cx="82" cy="25" r="4.5" fill="${p.accent}" stroke="${st}" stroke-width="2.5"/>
      <rect x="31" y="52" width="38" height="6" rx="3" fill="${p.accent}" stroke="${st}" stroke-width="2.2"/>`,
    k: `
      <ellipse cx="50" cy="84" rx="30" ry="7" fill="${p.bot}" stroke="${st}" stroke-width="3"/>
      <path d="M26 82 L31 54 H69 L74 82 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M30 54 C20 40 24 27 38 29 C43 30 47 34 50 38 C53 34 57 30 62 29 C76 27 80 40 70 54 Z" fill="${fill}" stroke="${st}" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="46.5" y="10" width="7" height="22" rx="2.5" fill="${p.accent}" stroke="${st}" stroke-width="2.4"/>
      <rect x="39" y="16" width="22" height="7" rx="2.5" fill="${p.accent}" stroke="${st}" stroke-width="2.4"/>
      <rect x="31" y="52" width="38" height="6" rx="3" fill="${p.accent}" stroke="${st}" stroke-width="2.2"/>`,
  };

  return `<svg viewBox="0 0 100 100" aria-hidden="true">${d}${shapes[type]}</svg>`;
}

export function getPianoSVG() {
  return `
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="84" rx="36" ry="8" fill="rgba(0,0,0,0.32)"/>
      <path d="M16 64 C16 40 34 26 62 26 C78 26 86 35 86 46 C86 58 76 66 64 66 L22 72 Z" fill="#18181b" stroke="#09090b" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M24 58 C28 42 42 33 62 33" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
      <rect x="18" y="65" width="54" height="14" rx="3" fill="#fafaf9" stroke="#09090b" stroke-width="3"/>
      <rect x="25" y="65" width="6" height="8" fill="#18181b"/>
      <rect x="35" y="65" width="6" height="8" fill="#18181b"/>
      <rect x="49" y="65" width="6" height="8" fill="#18181b"/>
      <rect x="59" y="65" width="6" height="8" fill="#18181b"/>
      <rect x="22" y="78" width="7" height="12" rx="2" fill="#27272a"/>
      <rect x="62" y="78" width="7" height="12" rx="2" fill="#27272a"/>
    </svg>`;
}
