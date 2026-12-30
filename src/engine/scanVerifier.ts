import jsQR from 'jsqr';
import { buildCollageBase, CANVAS_SIZE, composeFinalDoodleSvg, type CollageBase } from './doodleRenderer';
import { getContrastRatio } from './prng';
import { solveQArtQR } from './qartEncoder';
import { buildQRMatrix } from './qrMatrix';
import type { DoodleQRConfig, GeneratedDoodleResult, VerificationResult } from './types';

function renderSvgToImageData(svg: string, size: number, blurPx = 0): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        if (blurPx > 0 && 'filter' in ctx) {
          ctx.filter = `blur(${blurPx}px)`;
        }
        ctx.drawImage(img, 0, 0, size, size);
        ctx.filter = 'none';
        const data = ctx.getImageData(0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(data);
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG rasterization failed'));
    };
    img.src = url;
  });
}

async function sampleCollageMask(
  base: CollageBase
): Promise<{ inkMask: boolean[][]; priority: number[][] }> {
  const samplePx = 500;
  const imgData = await renderSvgToImageData(base.collageMaskSvg, samplePx, 0);
  const data = imgData.data;
  const scale = samplePx / CANVAS_SIZE;
  const N = base.gridSize;

  const inkMask: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const priority: number[][] = Array.from({ length: N }, () => Array(N).fill(5));

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cxPx = Math.round((base.offsetX + (c + 0.5) * base.modSize) * scale);
      const cyPx = Math.round((base.offsetY + (r + 0.5) * base.modSize) * scale);

      // Sample 3x3 patch around exact module center
      let darkCount = 0;
      let total = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = Math.min(samplePx - 1, Math.max(0, cxPx + dx));
          const py = Math.min(samplePx - 1, Math.max(0, cyPx + dy));
          const idx = (py * samplePx + px) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (lum < 165) darkCount++;
          total++;
        }
      }

      const isDark = darkCount / total >= 0.34;
      inkMask[r][c] = isDark;

      if (base.bannerModuleMask[r][c]) {
        // Absolute highest priority: keep `letschips.xyz` & surrounding halo spotless!
        priority[r][c] = 120;
      } else if (base.heroModuleMask[r][c]) {
        // Second highest: push ALL uncontrolled QArt bits OUT of the 16 hero doodles!
        priority[r][c] = 105;
      } else {
        priority[r][c] = 10;
      }
    }
  }

  return { inkMask, priority };
}

async function verifySvgScannable(
  svg: string,
  expectedContent: string
): Promise<{ crispDecoded: string | null; blurDecoded: string | null }> {
  const crispData = await renderSvgToImageData(svg, 560, 0);
  const crispRes = jsQR(crispData.data, crispData.width, crispData.height, {
    inversionAttempts: 'attemptBoth',
  });
  const crispDecoded = crispRes?.data ?? null;

  // Simulated smartphone camera capture: downscaled + subtle optical blur
  const blurData = await renderSvgToImageData(svg, 340, 0.45);
  const blurRes = jsQR(blurData.data, blurData.width, blurData.height, {
    inversionAttempts: 'attemptBoth',
  });
  const blurDecoded = blurRes?.data ?? null;

  if (crispDecoded === expectedContent && blurDecoded === expectedContent) {
    return { crispDecoded, blurDecoded };
  }
  return { crispDecoded, blurDecoded };
}

/**
 * Full-canvas QArt Cute Collage Pipeline:
 * 1. Draws the lush 15–18 illustration cute sketchbook collage FIRST.
 * 2. Samples exact module-center ink coverage onto the QR grid.
 * 3. Uses GF(2) Gauss-Jordan elimination over QR padding & RS parity bits so the REAL valid QR
 *    agrees with ~63% of our collage with ZERO Reed-Solomon errors!
 * 4. Adds ONLY adorable tiny confetti charms (hearts, sparkles, asterisks, stars, flowers, dots)
 *    on remaining dark QR gap cells — ZERO boring straight line strips!
 * 5. Runs progressive dual-mode jsQR verification (keeping ALL 15–18 doodles 100% visible!).
 */
export async function generateVerifiedDoodleQR(
  config: DoodleQRConfig
): Promise<GeneratedDoodleResult> {
  const targetContent = config.content.trim() || 'https://letschips.xyz';
  const contrastRatio = getContrastRatio(config.inkColor, config.bgColor);
  const base = buildCollageBase(config);

  let inkMask: boolean[][] | null = null;
  let priority: number[][] | null = null;

  try {
    const sampled = await sampleCollageMask(base);
    inkMask = sampled.inkMask;
    priority = sampled.priority;
  } catch {
    // Fallback for environments without full SVG->Canvas rendering
  }

  const target =
    inkMask ?? Array.from({ length: base.gridSize }, () => Array(base.gridSize).fill(false));
  const prio =
    priority ??
    Array.from({ length: base.gridSize }, (_, r) =>
      Array.from({ length: base.gridSize }, (_, c) =>
        base.bannerModuleMask[r][c] ? 120 : base.heroModuleMask[r][c] ? 105 : 10
      )
    );

  // Solve 100%-valid QArt QR matrix matching our full-canvas collage!
  const qartMatrix = solveQArtQR(targetContent, target, prio);
  const matrix = qartMatrix ?? buildQRMatrix(targetContent);

  let bestSvg = composeFinalDoodleSvg(config, base, matrix, inkMask, 0);
  let lastVerification: VerificationResult = {
    verified: false,
    crispDecoded: null,
    blurDecoded: null,
    version: matrix.version,
    gridSize: matrix.size,
    ecLevel: matrix.ecLevel,
    healLevel: 0,
    heroCount: base.placements.length,
    contrastRatio,
  };

  for (let healLevel = 0; healLevel <= 5; healLevel++) {
    const svg = composeFinalDoodleSvg(config, base, matrix, inkMask, healLevel);
    bestSvg = svg;

    try {
      const { crispDecoded, blurDecoded } = await verifySvgScannable(svg, targetContent);
      const crispOk = crispDecoded === targetContent;
      const blurOk = blurDecoded === targetContent;

      lastVerification = {
        verified: crispOk && blurOk,
        crispDecoded,
        blurDecoded,
        version: matrix.version,
        gridSize: matrix.size,
        ecLevel: matrix.ecLevel,
        healLevel,
        heroCount: base.placements.length,
        contrastRatio,
      };

      if (crispOk && blurOk) {
        return {
          svg,
          matrix,
          placements: base.placements,
          verification: lastVerification,
        };
      }
    } catch {
      break;
    }
  }

  return {
    svg: bestSvg,
    matrix,
    placements: base.placements,
    verification: lastVerification,
  };
}

export async function svgToPngBlob(svg: string, size = 2000): Promise<Blob> {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('PNG 导出失败'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建绘图画布');
    ctx.drawImage(img, 0, 0, size, size);

    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!pngBlob) throw new Error('生成 PNG 文件失败');
    return pngBlob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
