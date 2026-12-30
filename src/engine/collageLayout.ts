import { getHeroRecipeById, HERO_RECIPES, type HeroRecipe } from './heroDoodles';
import { fmt, wobbleRange, type RandFn } from './prng';
import type { HeroPlacement, RichnessLevel, ThemePackId } from './types';

export interface CollageSlot {
  /** Normalized coordinates inside QR inner box [0..1] */
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Preferred hero ID for classic balanced sketchbook look (when pack allows) */
  prefer: string;
  tier: 'core' | 'balanced' | 'rich';
  avoidCenterText?: boolean;
}

/**
 * 17 carefully arranged, non-overlapping sketchbook collage slots covering the
 * entire QR canvas around the 3 Finder corners and bottom-right Alignment square,
 * faithfully echoing the cozy, joyful composition of the reference image!
 */
const SKETCHBOOK_SLOTS: CollageSlot[] = [
  // Top band (between TL and TR finders)
  { cx: 0.34, cy: 0.135, w: 0.21, h: 0.22, prefer: 'lightbulb', tier: 'core' },
  { cx: 0.50, cy: 0.065, w: 0.10, h: 0.10, prefer: 'smiley', tier: 'rich' },
  { cx: 0.64, cy: 0.135, w: 0.22, h: 0.22, prefer: 'donut', tier: 'core' },

  // Upper sides (right below TL & TR finders, above center text)
  { cx: 0.065, cy: 0.285, w: 0.10, h: 0.13, prefer: 'tulip', tier: 'balanced' },
  { cx: 0.17, cy: 0.275, w: 0.10, h: 0.10, prefer: 'mushroom', tier: 'balanced' },
  { cx: 0.87, cy: 0.275, w: 0.12, h: 0.11, prefer: 'paw', tier: 'rich' },

  // Mid band when center text is OFF
  { cx: 0.50, cy: 0.38, w: 0.23, h: 0.15, prefer: 'butterfly', tier: 'core', avoidCenterText: true },

  // Mid-lower left (ice cream + cherries + friendly ghost above BL finder)
  { cx: 0.065, cy: 0.51, w: 0.10, h: 0.10, prefer: 'cherry', tier: 'balanced' },
  { cx: 0.15, cy: 0.64, w: 0.18, h: 0.24, prefer: 'iceCream', tier: 'core' },
  { cx: 0.055, cy: 0.72, w: 0.095, h: 0.12, prefer: 'ghost', tier: 'balanced' },

  // Center-lower (smiling cloud, sitting cat, big heart, umbrella)
  { cx: 0.40, cy: 0.50, w: 0.23, h: 0.15, prefer: 'cloud', tier: 'core' },
  { cx: 0.36, cy: 0.70, w: 0.22, h: 0.22, prefer: 'cat', tier: 'core' },
  { cx: 0.52, cy: 0.585, w: 0.11, h: 0.11, prefer: 'bigHeart', tier: 'balanced' },
  { cx: 0.555, cy: 0.71, w: 0.20, h: 0.17, prefer: 'umbrella', tier: 'core' },

  // Mid-right (ladybug, cookie, tulip/cupcake above alignment square)
  { cx: 0.68, cy: 0.535, w: 0.16, h: 0.16, prefer: 'ladybug', tier: 'core' },
  { cx: 0.865, cy: 0.51, w: 0.18, h: 0.18, prefer: 'cookie', tier: 'core' },
  { cx: 0.70, cy: 0.675, w: 0.10, h: 0.13, prefer: 'cupcake', tier: 'rich' },

  // Bottom band (between BL finder and bottom-right edge, avoiding alignment square around 0.76..0.90)
  { cx: 0.29, cy: 0.90, w: 0.14, h: 0.11, prefer: 'envelope', tier: 'core' },
  { cx: 0.435, cy: 0.90, w: 0.13, h: 0.10, prefer: 'crown', tier: 'balanced' },
  { cx: 0.60, cy: 0.895, w: 0.22, h: 0.17, prefer: 'watermelon', tier: 'core' },
];

export interface CollageRenderOutput {
  svg: string;
  placements: HeroPlacement[];
  /** Boolean mask of modules roughly inside any hero doodle bounding box */
  heroModuleMask: boolean[][];
}

export function buildCollageSvg(
  themePack: ThemePackId,
  richness: RichnessLevel,
  hasCenterText: boolean,
  inkColor: string,
  bgColor: string,
  penW: number,
  innerSize: number,
  offsetX: number,
  offsetY: number,
  gridSize: number,
  modSize: number,
  rand: RandFn,
  shuffleSeed: number
): CollageRenderOutput {
  const allowedTiers =
    richness === 'light'
      ? new Set(['core'])
      : richness === 'balanced'
        ? new Set(['core', 'balanced'])
        : new Set(['core', 'balanced', 'rich']);

  const slots = SKETCHBOOK_SLOTS.filter(
    (s) => allowedTiers.has(s.tier) && !(hasCenterText && s.avoidCenterText)
  );

  const eligibleRecipes = HERO_RECIPES.filter((r) => r.packs.includes(themePack));
  const fallbackPool = eligibleRecipes.length > 0 ? eligibleRecipes : HERO_RECIPES;

  // On seed 0 + mix pack, honor classic reference-inspired preferred pairings; otherwise shuffle joyfully!
  const shouldShuffle = shuffleSeed > 0 || themePack !== 'mix';
  const shuffledPool = [...fallbackPool].sort(() => rand() - 0.5);
  const usedIds = new Set<string>();

  const pickRecipe = (slot: CollageSlot): HeroRecipe => {
    if (!shouldShuffle) {
      const exact = getHeroRecipeById(slot.prefer);
      if (exact && exact.packs.includes(themePack)) {
        usedIds.add(exact.id);
        return exact;
      }
    }
    // Prefer unused recipes with similar aspect ratio
    const slotAspect = slot.w / slot.h;
    const candidates = shuffledPool
      .filter((r) => !usedIds.has(r.id))
      .sort(
        (a, b) =>
          Math.abs(Math.log(a.aspect / slotAspect)) - Math.abs(Math.log(b.aspect / slotAspect))
      );
    if (candidates.length > 0) {
      const pick = candidates[Math.min(candidates.length - 1, Math.floor(rand() * Math.min(3, candidates.length)))];
      usedIds.add(pick.id);
      return pick;
    }
    // Allow reuse if rich mode needs more than pack size
    return shuffledPool[Math.floor(rand() * shuffledPool.length)];
  };

  const heroModuleMask: boolean[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill(false)
  );
  const placements: HeroPlacement[] = [];
  const parts: string[] = [];

  for (const slot of slots) {
    const recipe = pickRecipe(slot);
    const boxW = slot.w * innerSize;
    const boxH = slot.h * innerSize;
    const scale = Math.min(boxW / recipe.vbW, boxH / recipe.vbH);
    const drawW = recipe.vbW * scale;
    const drawH = recipe.vbH * scale;
    const cxPx = offsetX + slot.cx * innerSize + wobbleRange(rand, innerSize * 0.008);
    const cyPx = offsetY + slot.cy * innerSize + wobbleRange(rand, innerSize * 0.008);

    // Subtle playful tilt matching hand-drawn sketchbook spontaneity
    const rotDeg = wobbleRange(rand, 5.5);
    const flipX = rand() < 0.22 && recipe.id !== 'lightbulb' ? -1 : 1;

    // Exact unified pen width converted to local viewBox coordinates!
    const localSw = penW / scale;
    const detSw = localSw * 0.88;

    const transform = [
      `translate(${fmt(cxPx)},${fmt(cyPx)})`,
      `rotate(${fmt(rotDeg)})`,
      `scale(${fmt(scale * flipX)},${fmt(scale)})`,
      `translate(${fmt(-recipe.vbW / 2)},${fmt(-recipe.vbH / 2)})`,
    ].join(' ');

    parts.push(
      `<g class="hero-${recipe.id}" transform="${transform}" fill="none" stroke="${inkColor}" stroke-width="${fmt(localSw)}" stroke-linecap="round" stroke-linejoin="round">${recipe.renderInk(fmt(detSw), inkColor, bgColor)}</g>`
    );

    // Mark approximate grid bounds so micro-charms know when they're inside vs outside a hero
    const c0 = Math.max(0, Math.floor((cxPx - drawW / 2 - offsetX) / modSize));
    const c1 = Math.min(gridSize - 1, Math.ceil((cxPx + drawW / 2 - offsetX) / modSize));
    const r0 = Math.max(0, Math.floor((cyPx - drawH / 2 - offsetY) / modSize));
    const r1 = Math.min(gridSize - 1, Math.ceil((cyPx + drawH / 2 - offsetY) / modSize));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        heroModuleMask[r][c] = true;
      }
    }

    placements.push({
      id: recipe.id,
      name: recipe.name,
      r0,
      c0,
      w: Math.max(1, c1 - c0 + 1),
      h: Math.max(1, r1 - r0 + 1),
      conflicts: 0,
    });
  }

  return {
    svg: `<g class="doodle-collage-layer">${parts.join('')}</g>`,
    placements,
    heroModuleMask,
  };
}
