import { renderAlignmentPattern, renderFinderPattern } from './finderPatterns';
import { renderHandTextSvg } from './handFont';
import { placeAndRenderHeroDoodles } from './heroDoodles';
import { renderMicroDoodles } from './microDoodles';
import { hashString, mulberry32 } from './prng';
import { buildQRMatrix, isFinderCell } from './qrMatrix';
import { getWobbleAmp, type BannerBounds, type DoodleQRConfig, type RenderResult } from './types';

export const CANVAS_SIZE = 1000;

const ALL_MASKS: Array<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7> = [0, 1, 2, 3, 4, 5, 6, 7];

function computeAlignmentRays(
  ar: number,
  ac: number,
  modules: boolean[][],
  size: number,
  skipMask: boolean[][]
): number[] {
  const checks: Array<[number, number, number]> = [
    [0, -3, 180],
    [0, 3, 0],
    [-3, 0, -90],
    [3, 0, 90],
    [-3, -3, -135],
    [-3, 3, -45],
    [3, -3, 135],
    [3, 3, 45],
  ];
  const angles: number[] = [];
  for (const [dr, dc, deg] of checks) {
    const r = ar + dr;
    const c = ac + dc;
    if (r >= 0 && r < size && c >= 0 && c < size && modules[r][c] && !skipMask[r][c]) {
      angles.push(deg);
      skipMask[r][c] = true;
    }
  }
  return angles;
}

function buildBannerReservation(
  config: DoodleQRConfig,
  healLevel: number,
  ecLevel: 'H' | 'Q' | 'M',
  size: number,
  modSize: number,
  offsetX: number,
  offsetY: number,
  innerSize: number,
  penW: number,
  wobbleAmp: number,
  randSeed: number
): { reserved: boolean[][]; banner: BannerBounds | null; svg: string } {
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  // Level 3 omits center banner while keeping cute hero doodles intact; Level 4 omits both.
  const canShowBanner =
    config.showCenterText &&
    config.centerText.trim().length > 0 &&
    ecLevel !== 'M' &&
    healLevel <= 2;

  if (!canShowBanner) {
    return { reserved, banner: null, svg: '' };
  }

  const widthRatio = healLevel === 2 ? 0.46 : healLevel === 1 ? 0.52 : 0.58;
  const heightRatio = healLevel === 2 ? 0.072 : healLevel === 1 ? 0.08 : 0.088;
  const maxW = innerSize * widthRatio;
  const maxH = innerSize * heightRatio;
  const cx = CANVAS_SIZE / 2;
  const cy = CANVAS_SIZE / 2;

  const rendered = renderHandTextSvg(
    config.centerText.trim(),
    cx,
    cy,
    maxW,
    maxH,
    config.inkColor,
    config.bgColor,
    penW,
    mulberry32(randSeed ^ 0x9e3779b9),
    wobbleAmp
  );

  const padX = modSize * 0.28;
  const padY = modSize * 0.16;
  const colStart = Math.max(0, Math.floor((cx - rendered.renderedW / 2 - padX - offsetX) / modSize));
  const colEnd = Math.min(size - 1, Math.ceil((cx + rendered.renderedW / 2 + padX - offsetX) / modSize));
  const rowStart = Math.max(0, Math.floor((cy - rendered.renderedH / 2 - padY - offsetY) / modSize));
  const rowEnd = Math.min(size - 1, Math.ceil((cy + rendered.renderedH / 2 + padY - offsetY) / modSize));

  const banner: BannerBounds = {
    x: cx - rendered.renderedW / 2,
    y: cy - rendered.renderedH / 2,
    w: rendered.renderedW,
    h: rendered.renderedH,
    rowStart,
    rowEnd,
    colStart,
    colEnd,
  };

  for (let r = rowStart; r <= rowEnd; r++) {
    for (let c = colStart; c <= colEnd; c++) {
      reserved[r][c] = true;
    }
  }

  return { reserved, banner, svg: rendered.svg };
}

/**
 * Renders the complete DoodleQR SVG with ONE unified marker pen width (penW = 0.50 * modSize),
 * transparent-interior cubic-Bezier hero illustrations, compact floating center lettering,
 * and automatic all-8 QR mask pattern selection for maximum scannability with ZERO stray dots.
 */
export function renderDoodleQR(config: DoodleQRConfig, healLevel = 0): RenderResult {
  const content = config.content.trim() || 'https://letschips.xyz';
  const baseSeed = hashString(content) ^ Math.imul(config.seed + 1, 2654435761);
  const quietZone = Math.max(2.2, Math.min(5, config.quietZone));

  // Search all 8 QR mask patterns at healLevel 0..3 to maximize hero count & minimize RS conflicts
  const masksToTry = healLevel === 4 ? [undefined] : ALL_MASKS;

  let bestPack: {
    matrix: ReturnType<typeof buildQRMatrix>;
    heroResult: ReturnType<typeof placeAndRenderHeroDoodles>;
    bannerInfo: ReturnType<typeof buildBannerReservation>;
    score: number;
    modSize: number;
    offsetX: number;
    offsetY: number;
    penW: number;
    wobbleAmp: number;
  } | null = null;

  for (const mPattern of masksToTry) {
    const matrix = buildQRMatrix(content, mPattern);
    const size = matrix.size;
    const totalModules = size + quietZone * 2;
    const modSize = CANVAS_SIZE / totalModules;
    const offsetX = quietZone * modSize;
    const offsetY = quietZone * modSize;
    const innerSize = size * modSize;
    const wobbleAmp = healLevel >= 3 ? getWobbleAmp(config.wobble) * 0.55 : getWobbleAmp(config.wobble);
    const penW = modSize * 0.5;

    const bannerInfo = buildBannerReservation(
      config,
      healLevel,
      matrix.ecLevel,
      size,
      modSize,
      offsetX,
      offsetY,
      innerSize,
      penW,
      wobbleAmp,
      baseSeed
    );

    const heroResult = placeAndRenderHeroDoodles(
      matrix,
      bannerInfo.reserved,
      config.themePack,
      config.richness,
      config.inkColor,
      config.bgColor,
      penW,
      modSize,
      offsetX,
      offsetY,
      mulberry32(baseSeed),
      healLevel,
      bannerInfo.banner !== null
    );

    // Strongly reward more hero doodles & fewer corrupted buckets / bit conflicts
    const score =
      heroResult.placements.length * 100 -
      heroResult.bucketCount * 8 -
      heroResult.totalConflicts * 1.6;

    if (!bestPack || score > bestPack.score) {
      bestPack = {
        matrix,
        heroResult,
        bannerInfo,
        score,
        modSize,
        offsetX,
        offsetY,
        penW,
        wobbleAmp,
      };
    }

    // Short-circuit if we're in emergency fallback
    if (healLevel === 4) break;
  }

  const chosen = bestPack!;
  const { matrix, heroResult, bannerInfo, modSize, offsetX, offsetY, penW, wobbleAmp } = chosen;
  const size = matrix.size;
  const microPenW = healLevel >= 1 ? modSize * 0.54 : penW;
  const rand = mulberry32(baseSeed ^ 0x517cc1b7);

  // Build skipMask from finders, alignment patterns, and hero doodles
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
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (heroResult.heroMask[r][c]) {
        skipMask[r][c] = true;
      }
    }
  }

  // Cute uniform-pen radiant sun dashes around alignment squares
  const alignSvg = matrix.alignmentCenters
    .map(([ar, ac]) => {
      const rays = computeAlignmentRays(ar, ac, matrix.modules, size, skipMask);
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

  // Render cohesive uniform-pen micro doodles for remaining dark QR modules
  const microSvg = renderMicroDoodles(
    matrix,
    skipMask,
    config.inkColor,
    config.bgColor,
    microPenW,
    modSize,
    offsetX,
    offsetY,
    rand,
    wobbleAmp
  );

  // Render 3 bold rounded hand-drawn Finder Patterns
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

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" role="img" aria-label="可爱手绘涂鸦二维码">`,
    `<rect x="0" y="0" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="${config.bgColor}" />`,
    microSvg,
    heroResult.renderedSvg,
    findersSvg,
    alignSvg,
    bannerInfo.svg,
    `</svg>`,
  ].join('\n');

  return {
    svg,
    matrix,
    placements: heroResult.placements,
    banner: bannerInfo.banner,
    healLevel,
  };
}
