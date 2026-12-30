import { fmt } from './prng';
import type { ThemePackId } from './types';

export interface HeroRecipe {
  id: string;
  name: string;
  /** Natural aspect ratio (width / height) */
  aspect: number;
  packs: ThemePackId[];
  /** Authored on local viewBox `0 0 vbW vbH` */
  vbW: number;
  vbH: number;
  renderInk: (det: string, ink: string, bg: string) => string;
}

const dotAt = (x: number, y: number, r: number, ink: string) =>
  `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}" fill="${ink}" stroke="none" />`;

const sprinkleAt = (x: number, y: number, angDeg: number, det: string, ink: string, len = 4.6) => {
  const rad = (angDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * len;
  const dy = Math.sin(rad) * len;
  return `<line x1="${fmt(x - dx)}" y1="${fmt(y - dy)}" x2="${fmt(x + dx)}" y2="${fmt(y + dy)}" stroke="${ink}" stroke-width="${det}" stroke-linecap="round" />`;
};

const xAt = (x: number, y: number, det: string, ink: string, r = 3.8) =>
  `<path d="M ${fmt(x - r)} ${fmt(y - r)} L ${fmt(x + r)} ${fmt(y + r)} M ${fmt(x + r)} ${fmt(y - r)} L ${fmt(x - r)} ${fmt(y + r)}" stroke="${ink}" stroke-width="${det}" stroke-linecap="round" />`;

/**
 * 20 charming, plump, smooth cubic-Bezier sketchbook illustrations
 * drawn with ONE unified marker pen width (penW) and clean transparent interiors.
 */
export const HERO_RECIPES: HeroRecipe[] = [
  {
    id: 'cat',
    name: '微笑小猫',
    aspect: 1.0,
    packs: ['mix', 'nature'],
    vbW: 100,
    vbH: 100,
    renderInk: (det, ink) => `
      <path d="M 33 90 C 21 88 22 68 31 54 C 28 43 29 22 33 12 C 38 11 43 22 50 22 C 57 22 62 11 67 12 C 71 22 72 43 69 54 C 78 68 79 88 67 90 Z" />
      <path d="M 32 89 C 14 89 9 72 17 65" />
      <path d="M 46 76 L 46 89 M 54 76 L 54 89" />
      ${dotAt(41, 38, 4.0, ink)}
      ${dotAt(59, 38, 4.0, ink)}
      <path stroke-width="${det}" d="M 44 48 Q 50 56 56 48" />
    `,
  },
  {
    id: 'donut',
    name: '糖针甜甜圈',
    aspect: 1.0,
    packs: ['mix', 'sweets'],
    vbW: 100,
    vbH: 100,
    renderInk: (det, ink) => `
      <path d="M 50 10 C 66 8 78 14 85 24 C 92 34 92 50 89 62 C 86 78 74 88 58 90 C 42 92 25 87 17 75 C 8 63 9 45 14 33 C 19 18 34 11 50 10 Z" />
      <circle cx="50" cy="50" r="14.5" />
      ${sprinkleAt(50, 22, -18, det, ink, 4.2)}
      ${sprinkleAt(72, 30, -52, det, ink, 4.0)}
      ${sprinkleAt(79, 51, 78, det, ink, 4.0)}
      ${sprinkleAt(69, 73, 38, det, ink, 4.0)}
      ${sprinkleAt(48, 79, -12, det, ink, 4.0)}
      ${sprinkleAt(27, 68, -58, det, ink, 4.0)}
      ${sprinkleAt(22, 46, 84, det, ink, 4.0)}
      ${sprinkleAt(31, 27, 36, det, ink, 4.0)}
    `,
  },
  {
    id: 'lightbulb',
    name: '灵感小灯泡',
    aspect: 0.92,
    packs: ['mix'],
    vbW: 100,
    vbH: 108,
    renderInk: (det) => `
      <path d="M 37 74 C 35 61 21 53 21 37 C 21 20 34 11 50 11 C 66 11 79 20 79 37 C 79 53 65 61 63 74 Z" />
      <path stroke-width="${det}" d="M 41 72 L 42 46 Q 46 39 50 48 Q 54 39 58 46 L 59 72" />
      <path d="M 38 84 L 62 84 M 42 94 L 58 94" />
      <path stroke-width="${det}" d="M 12 14 L 20 22 M 88 14 L 80 22 M 6 38 L 14 38 M 94 38 L 86 38 M 11 62 L 19 57 M 89 62 L 81 57" />
    `,
  },
  {
    id: 'iceCream',
    name: '甜筒冰淇淋',
    aspect: 0.78,
    packs: ['mix', 'sweets'],
    vbW: 84,
    vbH: 108,
    renderInk: (det, ink) => `
      <path d="M 16 48 L 42 98 L 68 48" />
      <path d="M 14 48 C 7 38 11 23 23 19 C 26 9 35 6 42 6 C 49 6 58 9 61 19 C 73 23 77 38 70 48 Q 61 55 52 47 Q 42 56 32 47 Q 23 55 14 48 Z" />
      ${sprinkleAt(31, 24, -30, det, ink, 3.8)}
      ${sprinkleAt(51, 21, 32, det, ink, 3.8)}
      ${sprinkleAt(57, 35, -45, det, ink, 3.6)}
      ${sprinkleAt(30, 36, 18, det, ink, 3.6)}
      ${xAt(33, 60, det, ink, 3.4)}
      ${xAt(51, 60, det, ink, 3.4)}
      ${xAt(42, 72, det, ink, 3.4)}
    `,
  },
  {
    id: 'watermelon',
    name: '西瓜切片',
    aspect: 1.25,
    packs: ['mix', 'sweets', 'nature'],
    vbW: 108,
    vbH: 86,
    renderInk: (_det, ink) => `
      <path d="M 54 10 Q 59 13 96 63 Q 54 81 12 63 Q 49 13 54 10 Z" />
      <path d="M 19 54 Q 54 71 89 54" />
      ${dotAt(54, 33, 3.4, ink)}
      ${dotAt(40, 46, 3.4, ink)}
      ${dotAt(54, 48, 3.4, ink)}
      ${dotAt(68, 46, 3.4, ink)}
    `,
  },
  {
    id: 'cloud',
    name: '微笑云朵',
    aspect: 1.55,
    packs: ['mix', 'nature'],
    vbW: 112,
    vbH: 72,
    renderInk: (det) => `
      <path d="M 18 60 C 6 60 6 38 20 34 C 22 14 48 10 60 24 C 74 16 88 26 88 40 C 102 42 102 60 90 60 Z" />
      <path stroke-width="${det}" d="M 42 42 Q 46 35 50 42 M 62 42 Q 66 35 70 42" />
      <path stroke-width="${det}" d="M 52 50 Q 56 54 60 50" />
    `,
  },
  {
    id: 'umbrella',
    name: '小雨伞',
    aspect: 1.2,
    packs: ['mix', 'nature'],
    vbW: 104,
    vbH: 86,
    renderInk: (det) => `
      <path d="M 10 43 C 14 18 31 11 52 11 C 73 11 90 18 94 43 Q 83 36 73 43 Q 62 36 52 43 Q 42 36 31 43 Q 21 36 10 43 Z" />
      <path d="M 52 4 L 52 11 M 52 41 L 52 70 C 52 79 38 79 36 70" />
      <path stroke-width="${det}" d="M 22 5 L 18 13 M 82 5 L 78 13" />
    `,
  },
  {
    id: 'ladybug',
    name: '波点小瓢虫',
    aspect: 0.96,
    packs: ['mix', 'nature'],
    vbW: 92,
    vbH: 96,
    renderInk: (det, ink) => `
      <path stroke-width="${det}" d="M 38 20 Q 32 10 25 11 M 54 20 Q 60 10 67 11" />
      <ellipse cx="46" cy="52" rx="31" ry="30" />
      <path d="M 46 31 L 46 82 M 21 35 Q 46 28 71 35" />
      ${dotAt(33, 50, 4.4, ink)}
      ${dotAt(59, 51, 4.4, ink)}
      ${dotAt(34, 65, 3.8, ink)}
      ${dotAt(57, 66, 3.8, ink)}
    `,
  },
  {
    id: 'cookie',
    name: '巧克力曲奇',
    aspect: 1.0,
    packs: ['mix', 'sweets'],
    vbW: 96,
    vbH: 96,
    renderInk: (_det, ink) => `
      <path d="M 58 12 C 34 7 12 24 12 48 C 12 72 30 87 52 85 C 74 83 88 66 85 45 C 73 46 68 39 68 29 C 58 29 55 22 58 12 Z" />
      ${dotAt(35, 33, 4.2, ink)}
      ${dotAt(28, 55, 4.5, ink)}
      ${dotAt(49, 49, 4.2, ink)}
      ${dotAt(47, 69, 4.0, ink)}
      ${dotAt(68, 61, 4.2, ink)}
      ${dotAt(80, 22, 2.8, ink)}
    `,
  },
  {
    id: 'envelope',
    name: '小情书信封',
    aspect: 1.32,
    packs: ['mix', 'sweets'],
    vbW: 96,
    vbH: 72,
    renderInk: (_det, ink) => `
      <rect x="8" y="8" width="80" height="56" rx="7" />
      <path d="M 10 11 L 48 40 L 86 11" />
      ${dotAt(48, 40, 4.4, ink)}
    `,
  },
  {
    id: 'crown',
    name: '可爱小皇冠',
    aspect: 1.35,
    packs: ['mix', 'sweets'],
    vbW: 96,
    vbH: 70,
    renderInk: () => `
      <path d="M 14 58 L 10 16 L 32 35 L 48 11 L 64 35 L 86 16 L 82 58 Q 48 62 14 58 Z" />
    `,
  },
  {
    id: 'ghost',
    name: '软萌小幽灵',
    aspect: 0.78,
    packs: ['mix', 'sweets'],
    vbW: 72,
    vbH: 92,
    renderInk: (_det, ink) => `
      <path d="M 12 78 L 12 38 C 12 19 22 10 36 10 C 50 10 60 19 60 38 L 60 78 Q 52 68 44 78 Q 36 68 28 78 Q 20 68 12 78 Z" />
      ${dotAt(27, 37, 4.2, ink)}
      ${dotAt(45, 37, 4.2, ink)}
    `,
  },
  {
    id: 'cherry',
    name: '双子小樱桃',
    aspect: 1.0,
    packs: ['mix', 'sweets', 'nature'],
    vbW: 76,
    vbH: 76,
    renderInk: (det) => `
      <path stroke-width="${det}" d="M 22 41 Q 29 12 43 11 Q 53 21 53 38" />
      <path stroke-width="${det}" d="M 43 11 Q 56 6 63 16 Q 50 19 43 11 Z" />
      <circle cx="21" cy="54" r="13.5" />
      <circle cx="54" cy="51" r="13.5" />
    `,
  },
  {
    id: 'tulip',
    name: '手绘郁金香',
    aspect: 0.78,
    packs: ['mix', 'nature'],
    vbW: 72,
    vbH: 92,
    renderInk: (det) => `
      <path stroke-width="${det}" d="M 36 46 L 36 82 M 36 72 Q 17 67 14 55 M 36 66 Q 55 61 58 49" />
      <path d="M 36 46 C 17 46 12 28 15 14 L 26 24 L 36 10 L 46 24 L 57 14 C 60 28 55 46 36 46 Z" />
    `,
  },
  {
    id: 'mushroom',
    name: '波点小蘑菇',
    aspect: 1.0,
    packs: ['mix', 'nature'],
    vbW: 76,
    vbH: 76,
    renderInk: (_det, ink) => `
      <path d="M 28 42 L 26 64 Q 38 68 50 64 L 48 42" />
      <path d="M 10 42 C 10 19 24 10 38 10 C 52 10 66 19 66 42 Z" />
      ${dotAt(27, 27, 3.6, ink)}
      ${dotAt(48, 29, 3.8, ink)}
    `,
  },
  {
    id: 'smiley',
    name: '开心笑脸',
    aspect: 1.0,
    packs: ['mix', 'nature'],
    vbW: 76,
    vbH: 76,
    renderInk: (det, ink) => `
      <circle cx="38" cy="38" r="28" />
      ${dotAt(28, 30, 3.8, ink)}
      ${dotAt(48, 30, 3.8, ink)}
      <path stroke-width="${det}" d="M 24 44 Q 38 58 52 44" />
    `,
  },
  {
    id: 'bigHeart',
    name: '手绘爱心',
    aspect: 1.05,
    packs: ['mix', 'sweets', 'nature', 'minimal'],
    vbW: 84,
    vbH: 80,
    renderInk: () => `
      <path d="M 42 70 C 18 52 8 36 11 22 C 14 10 29 8 42 22 C 55 8 70 10 73 22 C 76 36 66 52 42 70 Z" />
    `,
  },
  {
    id: 'cupcake',
    name: '奶油纸杯蛋糕',
    aspect: 0.85,
    packs: ['mix', 'sweets'],
    vbW: 82,
    vbH: 96,
    renderInk: (det, ink) => `
      <path d="M 18 50 L 25 85 Q 41 89 57 85 L 64 50" />
      <path stroke-width="${det}" d="M 32 52 L 35 84 M 50 52 L 47 84" />
      <path d="M 15 50 C 7 40 14 27 25 27 C 28 16 40 13 50 18 C 60 15 68 22 67 30 C 77 33 77 48 67 50 Z" />
      ${dotAt(41, 10, 4.4, ink)}
    `,
  },
  {
    id: 'butterfly',
    name: '灵动小蝴蝶',
    aspect: 1.2,
    packs: ['mix', 'nature'],
    vbW: 96,
    vbH: 80,
    renderInk: (det) => `
      <path stroke-width="${det}" d="M 45 24 Q 40 11 34 10 M 51 24 Q 56 11 62 10" />
      <path d="M 48 26 L 48 66" />
      <path d="M 48 34 C 30 12 10 18 14 38 C 16 48 30 48 48 46" />
      <path d="M 48 46 C 30 48 20 56 26 67 C 33 75 44 69 48 56" />
      <path d="M 48 34 C 66 12 86 18 82 38 C 80 48 66 48 48 46" />
      <path d="M 48 46 C 66 48 76 56 70 67 C 63 75 52 69 48 56" />
    `,
  },
  {
    id: 'paw',
    name: '萌萌猫爪',
    aspect: 1.0,
    packs: ['mix', 'nature'],
    vbW: 84,
    vbH: 84,
    renderInk: () => `
      <path d="M 42 42 C 26 42 18 56 22 67 C 26 75 35 72 42 70 C 49 72 58 75 62 67 C 66 56 58 42 42 42 Z" />
      <ellipse cx="20" cy="34" rx="7.5" ry="10" transform="rotate(-22 20 34)" />
      <ellipse cx="35" cy="20" rx="7" ry="10" transform="rotate(-6 35 20)" />
      <ellipse cx="52" cy="20" rx="7" ry="10" transform="rotate(8 52 20)" />
      <ellipse cx="66" cy="35" rx="7.5" ry="10" transform="rotate(24 66 35)" />
    `,
  },
];

export function getHeroRecipeById(id: string): HeroRecipe | undefined {
  return HERO_RECIPES.find((r) => r.id === id);
}
