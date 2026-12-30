import { buildCollageSvg } from './collageLayout';
import { renderAlignmentPattern, renderFinderPattern } from './finderPatterns';
import { renderHandTextSvg } from './handFont';
import { renderQArtDeltaAccents } from './microDoodles';
import { hashString, mulberry32 } from './prng';
import { selectQArtSpec, solveQArtQR } from './qartEncoder';
import { buildQRMatrix, isFinderCell } from './qrMatrix';
import { getWobbleAmp, type DoodleQRConfig, type HeroPlacement, type QRMatrixData, type RenderResult } from './types';

export const CANVAS_SIZE = 1000;

export interface CollageBase {
  gridSize: number;
  version: number;
  quietZone: number;
  modSize: number;
  offsetX: number;
  offsetY: number;
  innerSize: number;
  penW: number;
  wobbleAmp: number;
  collageSvg: string;
  collageMaskSvg: string;
  bannerSvg: string;
  placements: HeroPlacement[];
  heroModuleMask: boolean[][];
  bannerModuleMask: boolean[][];
  baseSeed: number;
}

/**
 * Step 1: Compose the full-canvas 15–18 illustration cute sketchbook collage FIRST,
 * independent of QR bits — so the art fills the entire square like a real hand-drawn poster!
 */
export function buildCollageBase(config: DoodleQRConfig): CollageBase {
  const content = config.content.trim() || 'https://letschips.xyz';
  const baseSeed = hashString(content) ^ Math.imul(config.seed + 1, 2654435761);
  const rand = mulberry32(baseSeed);

  const qartSpec = selectQArtSpec(content);
  const gridSize = qartSpec ? qartSpec.size : buildQRMatrix(content).size;
  const version = qartSpec ? qartSpec.version : buildQRMatrix(content).version;

  const quietZone = Math.max(2.2, Math.min(4.5, config.quietZone));
  const totalModules = gridSize + quietZone * 2;
  const modSize = CANVAS_SIZE / totalModules;
  const offsetX = quietZone * modSize;
  const offsetY = quietZone * modSize;
  const innerSize = gridSize * modSize;
  const wobbleAmp = getWobbleAmp(config.wobble);

  // Unified bold marker pen width (~12.9px on 1000px V5) matching measured reference image!
  const penW = Math.max(10.5, modSize * 0.54);

  // Floating center hand-lettered text (`letschips.xyz`), shifted slightly clear of fixed right payload cols
  const hasCenterText = config.showCenterText && config.centerText.trim().length > 0;
  let bannerSvg = '';
  const bannerModuleMask: boolean[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill(false)
  );

  if (hasCenterText) {
    const maxW = innerSize * 0.68;
    const maxH = innerSize * 0.125;
    const cx = offsetX + innerSize * 0.455;
    const cy = offsetY + innerSize * 0.375;

    const rendered = renderHandTextSvg(
      config.centerText.trim(),
      cx,
      cy,
      maxW,
      maxH,
      config.inkColor,
      config.bgColor,
      penW * 0.96,
      rand,
      wobbleAmp
    );
    bannerSvg = rendered.svg;

    const c0 = Math.max(0, Math.floor((cx - rendered.renderedW / 2 - offsetX) / modSize));
    const c1 = Math.min(gridSize - 1, Math.ceil((cx + rendered.renderedW / 2 - offsetX) / modSize));
    const r0 = Math.max(0, Math.floor((cy - rendered.renderedH / 2 - offsetY) / modSize));
    const r1 = Math.min(gridSize - 1, Math.ceil((cy + rendered.renderedH / 2 - offsetY) / modSize));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        bannerModuleMask[r][c] = true;
      }
    }
  }

  // Build the lush 15–18 slot cute sketchbook collage!
  const collage = buildCollageSvg(
    config.themePack,
    config.richness,
    hasCenterText,
    config.inkColor,
    config.bgColor,
    penW,
    innerSize,
    offsetX,
    offsetY,
    gridSize,
    modSize,
    rand,
    config.seed
  );

  // Clean black-on-white mask SVG containing the exact strokes (for offscreen center-pixel sampling)
  const collageMaskSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}">`,
    `<rect x="0" y="0" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="#FFFFFF" />`,
    collage.svg.split(config.inkColor).join('#000000'),
    bannerSvg.split(config.inkColor).join('#000000').split(config.bgColor).join('#FFFFFF'),
    `</svg>`,
  ].join('\n');

  return {
    gridSize,
    version,
    quietZone,
    modSize,
    offsetX,
    offsetY,
    innerSize,
    penW,
    wobbleAmp,
    collageSvg: collage.svg,
    collageMaskSvg,
    bannerSvg,
    placements: collage.placements,
    heroModuleMask: collage.heroModuleMask,
    bannerModuleMask,
    baseSeed,
  };
}

/**
 * Step 2: Compose the final SVG combining the FULL collage + QArt-aligned mini confetti charms
 * (hearts, sparkles, asterisks, stars, flowers, dots) + bold rounded Finders & Alignment squares!
 */
export function composeFinalDoodleSvg(
  config: DoodleQRConfig,
  base: CollageBase,
  matrix: QRMatrixData,
  collageInkMask: boolean[][] | null,
  healLevel: number
): string {
  const { modSize, offsetX, offsetY, penW, wobbleAmp, baseSeed } = base;
  const size = matrix.size;
  const rand = mulberry32(baseSeed ^ 0x517cc1b7);

  // Build skipMask from 3 Finder patterns + Alignment squares (drawn separately)
  const skipMask: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => isFinderCell(r, c, size))
  );
  for (const [ar, ac] of matrix.alignmentCenters) {
    for (let r = ar - 2; r <= ar + 2; r++) {
      for (let c = ac - 2; c <= ac + 2; c++) {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          skipMask[r][c] = true;
        }
      }
    }
  }

  // Adorable uniform-stroke gap charms ONLY in open margins outside doodles
  const accentsSvg = renderQArtDeltaAccents(
    matrix,
    skipMask,
    collageInkMask,
    base.heroModuleMask,
    base.bannerModuleMask,
    config.inkColor,
    config.bgColor,
    penW,
    modSize,
    offsetX,
    offsetY,
    rand,
    healLevel
  );

  // Bold hand-drawn rounded Finder Patterns
  const findersSvg = [
    renderFinderPattern(offsetX, offsetY, modSize, config.finderStyle, config.inkColor, config.bgColor, rand, wobbleAmp),
    renderFinderPattern(
      offsetX + (size - 7) * modSize,
      offsetY,
      modSize,
      config.finderStyle,
      config.inkColor,
      config.bgColor,
      rand,
      wobbleAmp
    ),
    renderFinderPattern(
      offsetX,
      offsetY + (size - 7) * modSize,
      modSize,
      config.finderStyle,
      config.inkColor,
      config.bgColor,
      rand,
      wobbleAmp
    ),
  ].join('');

  // Sleek Alignment Patterns with CONDITIONAL sun dashes ONLY on dark neighboring QR cells!
  const rayChecks: Array<[number, number, number]> = [
    [0, -3, 180],
    [0, 3, 0],
    [-3, 0, -90],
    [3, 0, 90],
    [-3, -3, -135],
    [-3, 3, -45],
    [3, -3, 135],
    [3, 3, 45],
  ];
  const alignSvg = matrix.alignmentCenters
    .map(([ar, ac]) => {
      const rays: number[] = [];
      for (const [dr, dc, deg] of rayChecks) {
        const rr = ar + dr;
        const cc = ac + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size && matrix.modules[rr][cc] && !skipMask[rr][cc]) {
          rays.push(deg);
          skipMask[rr][cc] = true;
        }
      }
      return renderAlignmentPattern(
        offsetX + (ac + 0.5) * modSize,
        offsetY + (ar + 0.5) * modSize,
        modSize,
        penW,
        config.inkColor,
        config.bgColor,
        rand,
        wobbleAmp,
        rays
      );
    })
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" role="img" aria-label="可爱手绘涂鸦二维码">`,
    `<rect x="0" y="0" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="${config.bgColor}" />`,
    base.collageSvg,
    base.bannerSvg,
    accentsSvg,
    findersSvg,
    alignSvg,
    `</svg>`,
  ].join('\n');
}

/**
 * Synchronous render helper (used by Vitest/Node & as fallback when canvas sampling is unavailable).
 */
export function renderDoodleQR(config: DoodleQRConfig, healLevel = 0): RenderResult {
  const content = config.content.trim() || 'https://letschips.xyz';
  const base = buildCollageBase(config);
  const size = base.gridSize;

  // Build simple analytical target favoring clean interiors inside hero boxes & center text
  const target: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const priority: number[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      if (base.bannerModuleMask[r][c]) return 120;
      if (base.heroModuleMask[r][c]) return 105;
      return 10;
    })
  );

  const qart = solveQArtQR(content, target, priority);
  const matrix = qart ?? buildQRMatrix(content);
  const svg = composeFinalDoodleSvg(config, base, matrix, null, healLevel);

  return {
    svg,
    matrix,
    placements: base.placements,
    banner: null,
    healLevel,
  };
}
