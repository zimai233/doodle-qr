import { fmt, wobbleRange, type RandFn } from './prng';
import type { HeroPlacement, QRMatrixData, RichnessLevel, ThemePackId } from './types';

interface HeroRenderCtx {
  x: number;
  y: number;
  wPx: number;
  hPx: number;
  penW: number;
  ink: string;
  bg: string;
  isDark: (dr: number, dc: number) => boolean;
}

interface HeroRecipe {
  id: string;
  name: string;
  w: number;
  h: number;
  packs: ThemePackId[];
  /** Preferred module pattern: 1 = dark, 0 = light, -1 = flexible garnish */
  mask: number[][];
  /**
   * Renders smooth uniform-pen cubic-Bezier artwork on local (w*20) x (h*20) canvas.
   * Interiors stay TRANSPARENT (fill="none") — never stamping opaque white wipes!
   */
  renderInk: (sw: string, det: string, ink: string, isDark: (dr: number, dc: number) => boolean) => string;
}

/** Tiny helper: cell center coordinates in local (w*20) x (h*20) space */
const cx = (dc: number) => dc * 20 + 10;
const cy = (dr: number) => dr * 20 + 10;

function sprinkleAt(x: number, y: number, angDeg: number, det: string, ink: string): string {
  const rad = (angDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * 4.2;
  const dy = Math.sin(rad) * 4.2;
  return `<line x1="${fmt(x - dx)}" y1="${fmt(y - dy)}" x2="${fmt(x + dx)}" y2="${fmt(y + dy)}" stroke="${ink}" stroke-width="${det}" stroke-linecap="round" />`;
}

function dotAt(x: number, y: number, r: number, ink: string): string {
  return `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}" fill="${ink}" stroke="none" />`;
}

function xAt(x: number, y: number, det: string, ink: string): string {
  return `<path d="M ${fmt(x - 3.6)} ${fmt(y - 3.6)} L ${fmt(x + 3.6)} ${fmt(y + 3.6)} M ${fmt(x + 3.6)} ${fmt(y - 3.6)} L ${fmt(x - 3.6)} ${fmt(y + 3.6)}" stroke="${ink}" stroke-width="${det}" stroke-linecap="round" />`;
}

function miniSparkleAt(x: number, y: number, ink: string): string {
  return `<path d="M ${fmt(x)} ${fmt(y - 5.5)} Q ${fmt(x + 1.8)} ${fmt(y - 1.8)} ${fmt(x + 5.5)} ${fmt(y)} Q ${fmt(x + 1.8)} ${fmt(y + 1.8)} ${fmt(x)} ${fmt(y + 5.5)} Q ${fmt(x - 1.8)} ${fmt(y + 1.8)} ${fmt(x - 5.5)} ${fmt(y)} Q ${fmt(x - 1.8)} ${fmt(y - 1.8)} ${fmt(x)} ${fmt(y - 5.5)} Z" fill="${ink}" stroke="none" />`;
}

function wrapHeroSvg(recipe: HeroRecipe, ctx: HeroRenderCtx): string {
  const vbW = recipe.w * 20;
  const vbH = recipe.h * 20;
  const scaleX = ctx.wPx / vbW;
  const scaleY = ctx.hPx / vbH;
  const avgScale = (scaleX + scaleY) / 2;

  const localSw = ctx.penW / avgScale;
  const detailSw = localSw * 0.88;
  const swStr = fmt(localSw);
  const detStr = fmt(detailSw);

  const transform = `translate(${fmt(ctx.x)},${fmt(ctx.y)}) scale(${fmt(scaleX)},${fmt(scaleY)})`;
  const ink = `<g fill="none" stroke="${ctx.ink}" stroke-width="${swStr}" stroke-linecap="round" stroke-linejoin="round">${recipe.renderInk(swStr, detStr, ctx.ink, ctx.isDark)}</g>`;

  return `<g class="hero-${recipe.id}" transform="${transform}">${ink}</g>`;
}

/**
 * 16 smooth, plump, designer-crafted uniform-pen cubic-Bezier hero illustrations.
 * Outlines pass cleanly over outer module centers (10, 30, 50, 70, 90),
 * interiors are transparent, and dynamic cute details align strictly to dark QR cells!
 */
export const HERO_RECIPES: HeroRecipe[] = [
  {
    id: 'cat',
    name: '微笑小猫',
    w: 5,
    h: 5,
    packs: ['mix', 'nature'],
    mask: [
      [-1, 1, 0, 1, -1],
      [-1, 1, 0, 1, -1],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 1],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const extras: string[] = [];
      // Optional tiny sparkles/hearts in dark corners around ears
      if (isDark(0, 0)) extras.push(dotAt(cx(0), cy(0), 4.6, ink));
      if (isDark(0, 4)) extras.push(miniSparkleAt(cx(4), cy(0), ink));
      if (isDark(1, 0)) extras.push(sprinkleAt(cx(0), cy(1), -20, det, ink));
      if (isDark(1, 4)) extras.push(sprinkleAt(cx(4), cy(1), 20, det, ink));
      // Subtle whiskers/fur spot on dark interior cells
      if (isDark(2, 2)) extras.push(dotAt(50, 52, 4.4, ink));
      if (isDark(3, 1)) extras.push(dotAt(cx(1), cy(3), 4.0, ink));
      if (isDark(3, 3)) extras.push(dotAt(cx(3), cy(3), 4.0, ink));
      return `
        <path d="M 30 90 C 16 88 18 68 28 54 C 24 44 26 22 30 10 C 36 10 42 22 50 22 C 58 22 64 10 70 10 C 74 22 76 44 72 54 C 82 68 84 88 70 90 Z" />
        <path d="M 28 90 C 10 90 6 72 14 66" />
        <path d="M 46 76 L 46 90 M 54 76 L 54 90" />
        ${dotAt(40, 38, 4.2, ink)}
        ${dotAt(60, 38, 4.2, ink)}
        <path stroke-width="${det}" d="M 44 48 Q 50 55 56 48" />
        ${extras.join('')}
      `;
    },
  },
  {
    id: 'donut',
    name: '糖针甜甜圈',
    w: 5,
    h: 5,
    packs: ['mix', 'sweets'],
    mask: [
      [0, 1, 1, 1, 0],
      [1, 0, -1, 0, 1],
      [1, -1, 0, -1, 1],
      [1, 0, -1, 0, 1],
      [0, 1, 1, 1, 0],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      // Mid-ring sprinkle positions strictly outside the r=14 inner donut hole (radius ~26-30 from 50,50)
      const garnishes: Array<[number, number, number, number, number]> = [
        [1, 2, 50, 22, -22],
        [2, 1, 22, 50, 68],
        [2, 3, 78, 50, -55],
        [3, 2, 50, 78, 24],
        [1, 1, 30, 30, 38],
        [1, 3, 70, 30, -40],
        [3, 1, 30, 70, -35],
        [3, 3, 70, 70, 52],
        [0, 0, 12, 12, 45],
        [0, 4, 88, 12, -45],
        [4, 0, 12, 88, -45],
        [4, 4, 88, 88, 45],
      ];
      const sp = garnishes
        .filter(([dr, dc]) => isDark(dr, dc))
        .map(([, , sx, sy, ang]) => sprinkleAt(sx, sy, ang, det, ink))
        .join('');
      return `
        <path d="M 50 10 C 66 8 78 14 84 24 C 92 34 92 50 89 62 C 86 78 74 88 58 90 C 42 92 26 88 18 76 C 9 64 9 46 13 34 C 18 18 34 11 50 10 Z" />
        <circle cx="50" cy="50" r="14" />
        ${sp}
      `;
    },
  },
  {
    id: 'lightbulb',
    name: '灵感小灯泡',
    w: 4,
    h: 5,
    packs: ['mix'],
    mask: [
      [-1, 1, 1, -1],
      [1, 0, 0, 1],
      [1, 0, 0, 1],
      [-1, 1, 1, -1],
      [0, 1, 1, 0],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const rays: string[] = [];
      if (isDark(0, 0)) rays.push(`<path stroke-width="${det}" d="M 6 6 L 16 15" />`);
      if (isDark(0, 3)) rays.push(`<path stroke-width="${det}" d="M 74 6 L 64 15" />`);
      if (isDark(3, 0)) rays.push(`<path stroke-width="${det}" d="M 6 70 L 18 63" />`);
      if (isDark(3, 3)) rays.push(`<path stroke-width="${det}" d="M 74 70 L 62 63" />`);
      if (isDark(1, 1)) rays.push(dotAt(cx(1), cy(1), 4.0, ink));
      if (isDark(1, 2)) rays.push(dotAt(cx(2), cy(1), 4.0, ink));
      return `
        <path d="M 28 70 C 26 58 10 50 10 34 C 10 18 24 10 40 10 C 56 10 70 18 70 34 C 70 50 54 58 52 70 Z" />
        <path stroke-width="${det}" d="M 31 68 L 32 42 Q 36 35 40 44 Q 44 35 48 42 L 49 68" />
        <path d="M 29 79 L 51 79 M 32 90 L 48 90" />
        ${rays.join('')}
      `;
    },
  },
  {
    id: 'iceCream',
    name: '甜筒冰淇淋',
    w: 4,
    h: 5,
    packs: ['mix', 'sweets'],
    mask: [
      [0, 1, 1, 0],
      [1, -1, -1, 1],
      [1, 1, 1, 1],
      [0, 1, 1, 0],
      [0, -1, -1, 0],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const extras: string[] = [];
      if (isDark(1, 1)) extras.push(sprinkleAt(cx(1), cy(1), -32, det, ink));
      if (isDark(1, 2)) extras.push(sprinkleAt(cx(2), cy(1), 36, det, ink));
      if (isDark(3, 1)) extras.push(xAt(cx(1) + 2, cy(3) - 4, det, ink));
      if (isDark(3, 2)) extras.push(xAt(cx(2) - 2, cy(3) - 4, det, ink));
      if (isDark(0, 0)) extras.push(miniSparkleAt(cx(0), cy(0), ink));
      if (isDark(0, 3)) extras.push(dotAt(cx(3), cy(0), 4.0, ink));
      return `
        <path d="M 14 48 L 40 92 L 66 48" />
        <path d="M 12 48 C 6 38 10 24 22 20 C 24 10 34 8 40 8 C 46 8 56 10 58 20 C 70 24 74 38 68 48 Q 59 54 50 47 Q 40 55 30 47 Q 21 54 12 48 Z" />
        <path stroke-width="${det}" d="M 38 68 L 43 73 M 43 68 L 38 73" />
        ${extras.join('')}
      `;
    },
  },
  {
    id: 'watermelon',
    name: '西瓜切片',
    w: 5,
    h: 4,
    packs: ['mix', 'sweets', 'nature'],
    mask: [
      [0, 0, 1, 0, 0],
      [0, 1, -1, 1, 0],
      [1, -1, -1, -1, 1],
      [1, 1, 1, 1, 1],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const seeds: string[] = [];
      if (isDark(1, 2)) seeds.push(dotAt(cx(2), cy(1), 4.0, ink));
      if (isDark(2, 1)) seeds.push(dotAt(cx(1), cy(2), 4.0, ink));
      if (isDark(2, 2)) seeds.push(dotAt(cx(2), cy(2), 4.0, ink));
      if (isDark(2, 3)) seeds.push(dotAt(cx(3), cy(2), 4.0, ink));
      return `
        <path d="M 50 10 Q 56 14 88 60 Q 50 76 12 60 Q 44 14 50 10 Z" />
        <path d="M 18 52 Q 50 68 82 52" />
        ${seeds.join('')}
      `;
    },
  },
  {
    id: 'cloud',
    name: '微笑云朵',
    w: 5,
    h: 3,
    packs: ['mix', 'nature'],
    mask: [
      [0, 1, 1, 0, 0],
      [1, 0, -1, 1, 1],
      [1, 1, 1, 1, 1],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const extras: string[] = [];
      if (isDark(0, 4)) extras.push(miniSparkleAt(cx(4), cy(0), ink));
      if (isDark(1, 1)) extras.push(dotAt(cx(1), cy(1), 3.6, ink));
      if (isDark(1, 2)) extras.push(dotAt(cx(2), cy(1), 3.6, ink));
      return `
        <path d="M 14 50 C 4 50 6 30 19 26 C 22 10 46 8 56 20 C 68 14 80 22 80 34 C 92 36 92 50 82 50 Z" />
        <path stroke-width="${det}" d="M 37 36 Q 41 30 45 36 M 55 36 Q 59 30 63 36" />
        ${extras.join('')}
      `;
    },
  },
  {
    id: 'umbrella',
    name: '小雨伞',
    w: 5,
    h: 4,
    packs: ['mix', 'nature'],
    mask: [
      [-1, 1, 1, 1, -1],
      [1, 0, 0, 0, 1],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 0, 0],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const drops: string[] = [];
      if (isDark(0, 0)) drops.push(`<path stroke-width="${det}" d="M 12 6 L 8 15" />`);
      if (isDark(0, 4)) drops.push(`<path stroke-width="${det}" d="M 88 6 L 84 15" />`);
      if (isDark(1, 1)) drops.push(dotAt(cx(1), cy(1), 3.4, ink));
      if (isDark(1, 3)) drops.push(dotAt(cx(3), cy(1), 3.4, ink));
      return `
        <path d="M 10 38 C 14 16 30 10 50 10 C 70 10 86 16 90 38 Q 80 32 70 38 Q 60 32 50 38 Q 40 32 30 38 Q 20 32 10 38 Z" />
        <path d="M 50 4 L 50 10 M 50 36 L 50 66 C 50 74 36 74 34 65" />
        ${drops.join('')}
      `;
    },
  },
  {
    id: 'ladybug',
    name: '波点小瓢虫',
    w: 4,
    h: 4,
    packs: ['mix', 'nature'],
    mask: [
      [0, 1, 1, 0],
      [1, -1, -1, 1],
      [1, -1, -1, 1],
      [0, 1, 1, 0],
    ],
    renderInk: (_sw, det, ink, isDark) => {
      const dots: string[] = [];
      if (isDark(1, 1)) dots.push(dotAt(cx(1) - 1, cy(1) + 4, 4.4, ink));
      if (isDark(1, 2)) dots.push(dotAt(cx(2) + 1, cy(1) + 4, 4.4, ink));
      if (isDark(2, 1)) dots.push(dotAt(cx(1) - 1, cy(2) - 1, 4.2, ink));
      if (isDark(2, 2)) dots.push(dotAt(cx(2) + 1, cy(2) - 1, 4.2, ink));
      return `
        <path stroke-width="${det}" d="M 32 16 Q 27 8 22 9 M 48 16 Q 53 8 58 9" />
        <ellipse cx="40" cy="43" rx="28" ry="27" />
        <path d="M 40 24 L 40 70 M 18 28 Q 40 22 62 28" />
        ${dots.join('')}
      `;
    },
  },
  {
    id: 'cookie',
    name: '巧克力曲奇',
    w: 4,
    h: 4,
    packs: ['mix', 'sweets'],
    mask: [
      [0, 1, 1, 0],
      [1, -1, -1, 1],
      [1, -1, -1, 1],
      [0, 1, 1, 0],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const chips: string[] = [];
      if (isDark(1, 1)) chips.push(dotAt(cx(1), cy(1), 4.4, ink));
      if (isDark(1, 2)) chips.push(dotAt(cx(2) - 2, cy(1) + 2, 4.0, ink));
      if (isDark(2, 1)) chips.push(dotAt(cx(1), cy(2), 4.4, ink));
      if (isDark(2, 2)) chips.push(dotAt(cx(2), cy(2), 4.4, ink));
      if (isDark(0, 3)) chips.push(dotAt(cx(3), cy(0), 3.6, ink));
      return `
        <path d="M 48 11 C 28 7 10 22 10 40 C 10 58 24 72 42 71 C 60 70 72 56 70 39 C 60 40 56 34 56 26 C 48 26 46 20 48 11 Z" />
        ${chips.join('')}
      `;
    },
  },
  {
    id: 'envelope',
    name: '小情书信封',
    w: 4,
    h: 3,
    packs: ['mix', 'sweets'],
    mask: [
      [1, 1, 1, 1],
      [1, 0, 0, 1],
      [1, 1, 1, 1],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const extras: string[] = [];
      if (isDark(1, 1)) extras.push(dotAt(cx(1), cy(1), 3.8, ink));
      if (isDark(1, 2)) extras.push(dotAt(cx(2), cy(1), 3.8, ink));
      return `
        <rect x="8" y="8" width="64" height="44" rx="6" />
        <path d="M 10 10 L 40 33 L 70 10" />
        ${dotAt(40, 33, 4.0, ink)}
        ${extras.join('')}
      `;
    },
  },
  {
    id: 'crown',
    name: '可爱小皇冠',
    w: 4,
    h: 3,
    packs: ['mix', 'sweets'],
    mask: [
      [1, 0, 1, 0],
      [1, 0, 0, 1],
      [1, 1, 1, 1],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const gems: string[] = [];
      if (isDark(1, 1)) gems.push(dotAt(cx(1), cy(1) + 4, 3.8, ink));
      if (isDark(1, 2)) gems.push(dotAt(cx(2), cy(1) + 4, 3.8, ink));
      return `
        <path d="M 12 50 L 10 14 L 28 30 L 40 10 L 52 30 L 70 14 L 68 50 Q 40 54 12 50 Z" />
        ${gems.join('')}
      `;
    },
  },
  {
    id: 'ghost',
    name: '软萌小幽灵',
    w: 3,
    h: 4,
    packs: ['mix', 'sweets'],
    mask: [
      [0, 1, 0],
      [1, 0, 1],
      [1, 0, 1],
      [1, 0, 1],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const extras: string[] = [];
      if (isDark(2, 1)) extras.push(dotAt(cx(1), cy(2), 3.6, ink));
      return `
        <path d="M 10 68 L 10 34 C 10 18 19 10 30 10 C 41 10 50 18 50 34 L 50 68 Q 43 59 37 68 Q 30 59 23 68 Q 17 59 10 68 Z" />
        ${dotAt(23, 33, 3.8, ink)}
        ${dotAt(37, 33, 3.8, ink)}
        ${extras.join('')}
      `;
    },
  },
  {
    id: 'cherry',
    name: '双子小樱桃',
    w: 3,
    h: 3,
    packs: ['mix', 'sweets', 'nature'],
    mask: [
      [0, 1, 0],
      [1, 0, 1],
      [1, 0, 1],
    ],
    renderInk: (_sw, det, _ink, _isDark) => `
      <path stroke-width="${det}" d="M 18 33 Q 24 10 34 10 Q 42 18 42 30" />
      <path stroke-width="${det}" d="M 34 10 Q 44 6 50 14 Q 40 16 34 10 Z" />
      <circle cx="17" cy="43" r="10.5" />
      <circle cx="43" cy="41" r="10.5" />
    `,
  },
  {
    id: 'tulip',
    name: '手绘郁金香',
    w: 3,
    h: 4,
    packs: ['mix', 'nature'],
    mask: [
      [1, 1, 1],
      [1, 1, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    renderInk: (_sw, det, _ink, _isDark) => `
      <path stroke-width="${det}" d="M 30 40 L 30 72 M 30 62 Q 14 58 12 48 M 30 58 Q 46 54 48 44" />
      <path d="M 30 39 C 14 39 10 24 12 12 L 22 20 L 30 9 L 38 20 L 48 12 C 50 24 46 39 30 39 Z" />
    `,
  },
  {
    id: 'mushroom',
    name: '波点小蘑菇',
    w: 3,
    h: 3,
    packs: ['mix', 'nature'],
    mask: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    renderInk: (_sw, _det, ink, isDark) => {
      const dots: string[] = [];
      if (isDark(1, 0)) dots.push(dotAt(18, 22, 3.2, ink));
      if (isDark(1, 2)) dots.push(dotAt(42, 23, 3.2, ink));
      return `
        <path d="M 22 33 L 21 51 Q 30 54 39 51 L 38 33" />
        <path d="M 8 33 C 8 15 19 8 30 8 C 41 8 52 15 52 33 Z" />
        ${dots.join('')}
      `;
    },
  },
  {
    id: 'smiley',
    name: '开心笑脸',
    w: 3,
    h: 3,
    packs: ['mix', 'nature'],
    mask: [
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0],
    ],
    renderInk: (_sw, det, ink, _isDark) => `
      <circle cx="30" cy="30" r="22" />
      ${dotAt(22, 24, 3.4, ink)}
      ${dotAt(38, 24, 3.4, ink)}
      <path stroke-width="${det}" d="M 19 35 Q 30 46 41 35" />
    `,
  },
];

function getMaxHeroes(richness: RichnessLevel, version: number): number {
  const base = richness === 'light' ? 4 : richness === 'balanced' ? 6 : 8;
  const bonus = version >= 5 ? 2 : version === 4 ? 0 : -1;
  return Math.max(0, base + bonus);
}

export interface OccupiedInfo {
  heroMask: boolean[][];
  placements: HeroPlacement[];
  renderedSvg: string;
  bucketCount: number;
  totalConflicts: number;
}

export function placeAndRenderHeroDoodles(
  matrix: QRMatrixData,
  bannerReserved: boolean[][],
  themePack: ThemePackId,
  richness: RichnessLevel,
  inkColor: string,
  bgColor: string,
  penW: number,
  modSize: number,
  offsetX: number,
  offsetY: number,
  rand: RandFn,
  healLevel: number,
  hasBanner = true
): OccupiedInfo {
  const size = matrix.size;
  const heroMask: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  if (themePack === 'minimal' || healLevel >= 4) {
    return { heroMask, placements: [], renderedSvg: '', bucketCount: 0, totalConflicts: 0 };
  }

  const eligible = HERO_RECIPES.filter((r) => r.packs.includes(themePack));
  const rawMax = getMaxHeroes(richness, matrix.version);
  const maxHeroes =
    healLevel === 3
      ? Math.min(5, rawMax)
      : healLevel === 2
        ? Math.min(4, rawMax)
        : healLevel === 1
          ? Math.min(5, rawMax)
          : rawMax;

  // Tight Reed-Solomon 2x4 codeword-bucket budget so hero doodles pass at Level 0–1!
  const scaleFactor = matrix.version >= 5 ? 1.5 : matrix.version === 4 ? 1.0 : 0.72;
  const baseBuckets =
    matrix.ecLevel === 'H'
      ? healLevel === 3
        ? 10 // banner omitted at level 3
        : healLevel === 2
          ? 6
          : healLevel === 1
            ? 8
            : hasBanner
              ? 10
              : 15
      : matrix.ecLevel === 'Q'
        ? 6
        : 0;
  const maxBucketBudget = Math.floor(baseBuckets * scaleFactor);

  if (maxBucketBudget <= 0 || maxHeroes <= 0) {
    return { heroMask, placements: [], renderedSvg: '', bucketCount: 0, totalConflicts: 0 };
  }

  // Shuffle recipes deterministically; interleave iconic big heroes with compact 3x3–4x4 charms
  const bigIds = new Set(['cat', 'donut', 'lightbulb', 'iceCream', 'watermelon', 'cloud', 'umbrella']);
  const shuffledBig = eligible.filter((r) => bigIds.has(r.id)).sort(() => rand() - 0.5);
  const shuffledSmall = eligible.filter((r) => !bigIds.has(r.id)).sort(() => rand() - 0.5);
  const ordered: HeroRecipe[] = [];
  const maxLen = Math.max(shuffledBig.length, shuffledSmall.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < shuffledBig.length) ordered.push(shuffledBig[i]);
    if (i < shuffledSmall.length) ordered.push(shuffledSmall[i]);
  }

  const placements: HeroPlacement[] = [];
  const usedIds = new Set<string>();
  const corruptedBuckets = new Set<string>();
  let totalConflicts = 0;
  const zoneCounts = [0, 0, 0, 0];
  const svgParts: string[] = [];

  for (const recipe of ordered) {
    if (placements.length >= maxHeroes) break;
    if (usedIds.has(recipe.id)) continue;

    let best: {
      r0: number;
      c0: number;
      score: number;
      conflicts: number;
      newBuckets: string[];
      zone: number;
    } | null = null;

    for (let r0 = 0; r0 <= size - recipe.h; r0++) {
      for (let c0 = 0; c0 <= size - recipe.w; c0++) {
        let blocked = false;
        let conflicts = 0;
        let matches = 0;
        const candBuckets = new Set<string>();

        for (let dr = 0; dr < recipe.h && !blocked; dr++) {
          for (let dc = 0; dc < recipe.w && !blocked; dc++) {
            const r = r0 + dr;
            const c = c0 + dc;
            if (matrix.functional[r][c] || heroMask[r][c] || bannerReserved[r][c]) {
              blocked = true;
              break;
            }
            const want = recipe.mask[dr][dc];
            const actual = matrix.modules[r][c] ? 1 : 0;
            if (want !== -1) {
              if (want === actual) {
                matches++;
              } else {
                conflicts++;
                const key = `${Math.floor(r / 4)}_${Math.floor(c / 2)}`;
                if (!corruptedBuckets.has(key)) candBuckets.add(key);
              }
            }
          }
        }

        if (blocked) continue;
        if (corruptedBuckets.size + candBuckets.size > maxBucketBudget) continue;

        const centerR = r0 + recipe.h / 2;
        const centerC = c0 + recipe.w / 2;
        const zone = (centerR < size / 2 ? 0 : 2) + (centerC < size / 2 ? 0 : 1);

        let tooClose = false;
        for (const p of placements) {
          const d = Math.hypot(centerR - (p.r0 + p.h / 2), centerC - (p.c0 + p.w / 2));
          if (d < Math.max(recipe.w, recipe.h) * 0.68 + 1.2) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const score =
          matches * 2.8 -
          candBuckets.size * 5.6 -
          conflicts * 2.4 -
          zoneCounts[zone] * 2.8 +
          wobbleRange(rand, 1.4);
        if (!best || score > best.score) {
          best = { r0, c0, score, conflicts, newBuckets: Array.from(candBuckets), zone };
        }
      }
    }

    if (best) {
      for (let dr = 0; dr < recipe.h; dr++) {
        for (let dc = 0; dc < recipe.w; dc++) {
          heroMask[best.r0 + dr][best.c0 + dc] = true;
        }
      }
      for (const b of best.newBuckets) corruptedBuckets.add(b);
      totalConflicts += best.conflicts;
      zoneCounts[best.zone]++;
      usedIds.add(recipe.id);
      placements.push({
        id: recipe.id,
        name: recipe.name,
        r0: best.r0,
        c0: best.c0,
        w: recipe.w,
        h: recipe.h,
        conflicts: best.conflicts,
      });

      const localIsDark = (dr: number, dc: number) => {
        const r = best!.r0 + dr;
        const c = best!.c0 + dc;
        return r >= 0 && r < size && c >= 0 && c < size ? matrix.modules[r][c] : false;
      };

      svgParts.push(
        wrapHeroSvg(recipe, {
          x: offsetX + best.c0 * modSize,
          y: offsetY + best.r0 * modSize,
          wPx: recipe.w * modSize,
          hPx: recipe.h * modSize,
          penW,
          ink: inkColor,
          bg: bgColor,
          isDark: localIsDark,
        })
      );
    }
  }

  return {
    heroMask,
    placements,
    renderedSvg: svgParts.join(''),
    bucketCount: corruptedBuckets.size,
    totalConflicts,
  };
}
