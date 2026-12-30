import { fmt, wobbleRange, type RandFn } from './prng';
import type { QRMatrixData } from './types';

function drawMiniHeart(cx: number, cy: number, S: number, penW: number, ink: string): string {
  const r = S * 0.36;
  const d = [
    `M ${fmt(cx)} ${fmt(cy + r * 0.95)}`,
    `C ${fmt(cx - r * 1.4)} ${fmt(cy + r * 0.15)} ${fmt(cx - r * 1.25)} ${fmt(cy - r * 1.0)} ${fmt(cx - r * 0.5)} ${fmt(cy - r * 0.95)}`,
    `C ${fmt(cx - r * 0.15)} ${fmt(cy - r * 0.9)} ${fmt(cx)} ${fmt(cy - r * 0.55)} ${fmt(cx)} ${fmt(cy - r * 0.48)}`,
    `C ${fmt(cx)} ${fmt(cy - r * 0.55)} ${fmt(cx + r * 0.15)} ${fmt(cy - r * 0.9)} ${fmt(cx + r * 0.5)} ${fmt(cy - r * 0.95)}`,
    `C ${fmt(cx + r * 1.25)} ${fmt(cy - r * 1.0)} ${fmt(cx + r * 1.4)} ${fmt(cy + r * 0.15)} ${fmt(cx)} ${fmt(cy + r * 0.95)}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.25)}" stroke-linejoin="round" />`;
}

function drawSparkle(cx: number, cy: number, S: number, penW: number, ink: string): string {
  const rOut = S * 0.46;
  const rIn = S * 0.22;
  const d = [
    `M ${fmt(cx)} ${fmt(cy - rOut)}`,
    `Q ${fmt(cx + rIn * 0.45)} ${fmt(cy - rIn * 0.45)} ${fmt(cx + rOut)} ${fmt(cy)}`,
    `Q ${fmt(cx + rIn * 0.45)} ${fmt(cy + rIn * 0.45)} ${fmt(cx)} ${fmt(cy + rOut)}`,
    `Q ${fmt(cx - rIn * 0.45)} ${fmt(cy + rIn * 0.45)} ${fmt(cx - rOut)} ${fmt(cy)}`,
    `Q ${fmt(cx - rIn * 0.45)} ${fmt(cy - rIn * 0.45)} ${fmt(cx)} ${fmt(cy - rOut)}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.22)}" stroke-linejoin="round" />`;
}

function drawAsterisk(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const r = S * 0.34;
  const rot = (rand() - 0.5) * 0.35;
  const sw = penW * 0.58;
  const lines: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    lines.push(
      `<line x1="${fmt(cx - dx)}" y1="${fmt(cy - dy)}" x2="${fmt(cx + dx)}" y2="${fmt(cy + dy)}" stroke="${ink}" stroke-width="${fmt(sw)}" stroke-linecap="round" />`
    );
  }
  return `${lines.join('')}<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(penW * 0.42)}" fill="${ink}" />`;
}

function drawStar(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const rot = (rand() - 0.5) * 0.35;
  const rOut = S * 0.44;
  const rIn = S * 0.25;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push(`${i === 0 ? 'M' : 'L'} ${fmt(cx + Math.cos(a) * r)} ${fmt(cy + Math.sin(a) * r)}`);
  }
  return `<path d="${pts.join(' ')} Z" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.18)}" stroke-linejoin="round" />`;
}

function drawMarkerDot(cx: number, cy: number, penW: number, ink: string, scale = 1): string {
  return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(Math.max(penW * 0.58, penW * 0.62 * scale))}" fill="${ink}" />`;
}

function drawHorizontalWave(
  x1: number,
  x2: number,
  y: number,
  cells: number,
  penW: number,
  ink: string,
  amp: number,
  flip: number
): string {
  if (cells === 2) {
    const mx = (x1 + x2) / 2;
    return `<path d="M ${fmt(x1)} ${fmt(y)} Q ${fmt(mx)} ${fmt(y + amp * 1.1 * flip)} ${fmt(x2)} ${fmt(y)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW)}" stroke-linecap="round" />`;
  }
  const step = (x2 - x1) / 2;
  const c1x = x1 + step * 0.5;
  const c2x = x1 + step * 1.5;
  const mx = x1 + step;
  return `<path d="M ${fmt(x1)} ${fmt(y)} Q ${fmt(c1x)} ${fmt(y - amp * flip)} ${fmt(mx)} ${fmt(y)} Q ${fmt(c2x)} ${fmt(y + amp * flip)} ${fmt(x2)} ${fmt(y)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW)}" stroke-linecap="round" />`;
}

function drawVerticalWave(
  x: number,
  y1: number,
  y2: number,
  cells: number,
  penW: number,
  ink: string,
  amp: number,
  flip: number
): string {
  if (cells === 2) {
    const my = (y1 + y2) / 2;
    return `<path d="M ${fmt(x)} ${fmt(y1)} Q ${fmt(x + amp * 1.1 * flip)} ${fmt(my)} ${fmt(x)} ${fmt(y2)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW)}" stroke-linecap="round" />`;
  }
  const step = (y2 - y1) / 2;
  const c1y = y1 + step * 0.5;
  const c2y = y1 + step * 1.5;
  const my = y1 + step;
  return `<path d="M ${fmt(x)} ${fmt(y1)} Q ${fmt(x - amp * flip)} ${fmt(c1y)} ${fmt(x)} ${fmt(my)} Q ${fmt(x + amp * flip)} ${fmt(c2y)} ${fmt(x)} ${fmt(y2)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW)}" stroke-linecap="round" />`;
}

function drawHorizontalArrow(
  x1: number,
  x2: number,
  y: number,
  S: number,
  penW: number,
  ink: string
): string {
  const head = S * 0.34;
  return [
    `<line x1="${fmt(x1)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y)}" stroke="${ink}" stroke-width="${fmt(penW)}" stroke-linecap="round" />`,
    `<path d="M ${fmt(x2 - head)} ${fmt(y - head * 0.85)} L ${fmt(x2 + head * 0.12)} ${fmt(y)} L ${fmt(x2 - head)} ${fmt(y + head * 0.85)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW * 0.86)}" stroke-linecap="round" stroke-linejoin="round" />`,
  ].join('');
}

/**
 * Renders all remaining QR data modules using the EXACT unified marker pen width (penW).
 * Decomposes dark clusters into short playful hand-drawn strokes (max length 2-3), wavy lines,
 * tiny arrows, hearts, sparkles, asterisks, stars, and marker dots — ZERO blocky QR maze snakes!
 */
export function renderMicroDoodles(
  matrix: QRMatrixData,
  skipMask: boolean[][],
  inkColor: string,
  _bgColor: string,
  penW: number,
  modSize: number,
  offsetX: number,
  offsetY: number,
  rand: RandFn,
  wobbleAmp: number
): string {
  const size = matrix.size;
  const S = modSize;
  const waveAmp = S * Math.max(0.08, Math.min(0.18, 0.09 + wobbleAmp * 0.8));
  const parts: string[] = [];

  const visited: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const canTake = (r: number, c: number) =>
    r >= 0 &&
    r < size &&
    c >= 0 &&
    c < size &&
    matrix.modules[r][c] &&
    !skipMask[r][c] &&
    !visited[r][c] &&
    !matrix.functional[r][c];

  // 1. Timing patterns (row 6 and col 6): crisp uniform rounded dots & occasional mini hearts
  for (let i = 8; i < size - 8; i++) {
    if (matrix.modules[6][i] && !skipMask[6][i]) {
      const cx = offsetX + (i + 0.5) * S;
      const cy = offsetY + 6.5 * S;
      parts.push(
        i % 4 === 0 ? drawMiniHeart(cx, cy, S * 0.92, penW, inkColor) : drawMarkerDot(cx, cy, penW, inkColor, 1.06)
      );
      visited[6][i] = true;
    }
    if (matrix.modules[i][6] && !skipMask[i][6]) {
      const cx = offsetX + 6.5 * S;
      const cy = offsetY + (i + 0.5) * S;
      parts.push(
        i % 4 === 2 ? drawSparkle(cx, cy, S * 0.92, penW, inkColor) : drawMarkerDot(cx, cy, penW, inkColor, 1.06)
      );
      visited[i][6] = true;
    }
  }

  // Preserve non-timing functional cells (dark module / version info) as clean uniform dots
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix.modules[r][c] && matrix.functional[r][c] && !skipMask[r][c] && !visited[r][c]) {
        const cx = offsetX + (c + 0.5) * S;
        const cy = offsetY + (r + 0.5) * S;
        parts.push(drawMarkerDot(cx, cy, penW, inkColor, 1.08));
        visited[r][c] = true;
      }
    }
  }

  // 2. Greedily carve remaining dark cells into playful short strokes (max length 3)
  //    Alternating H/V preference by row+col keeps the composition airy and sketchbook-like!
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!canTake(r, c)) continue;

      const preferVertical = rand() < 0.34;
      const cx = offsetX + (c + 0.5) * S;
      const cy = offsetY + (r + 0.5) * S;
      const flip = rand() < 0.5 ? 1 : -1;

      if (!preferVertical && canTake(r, c + 1)) {
        const len = canTake(r, c + 2) ? 3 : 2;
        const xEnd = offsetX + (c + len - 0.5) * S;
        if (len === 3 && rand() < 0.28 && c + 3 < size && !matrix.modules[r][c + 3]) {
          parts.push(drawHorizontalArrow(cx, xEnd, cy, S, penW, inkColor));
        } else {
          parts.push(drawHorizontalWave(cx, xEnd, cy, len, penW, inkColor, waveAmp, flip));
        }
        // Subtle anchor guarantees center pixel coverage even on tall waves
        for (let k = 0; k < len; k++) {
          visited[r][c + k] = true;
          if (len === 3 && k === 1) {
            parts.push(drawMarkerDot(offsetX + (c + k + 0.5) * S, cy, penW, inkColor, 0.85));
          }
        }
        continue;
      }

      if (canTake(r + 1, c)) {
        const len = canTake(r + 2, c) ? 3 : 2;
        const yEnd = offsetY + (r + len - 0.5) * S;
        parts.push(drawVerticalWave(cx, cy, yEnd, len, penW, inkColor, waveAmp, flip));
        for (let k = 0; k < len; k++) {
          visited[r + k][c] = true;
          if (len === 3 && k === 1) {
            parts.push(drawMarkerDot(cx, offsetY + (r + k + 0.5) * S, penW, inkColor, 0.85));
          }
        }
        continue;
      }

      if (preferVertical && canTake(r, c + 1)) {
        const len = canTake(r, c + 2) ? 3 : 2;
        const xEnd = offsetX + (c + len - 0.5) * S;
        parts.push(drawHorizontalWave(cx, xEnd, cy, len, penW, inkColor, waveAmp, flip));
        for (let k = 0; k < len; k++) {
          visited[r][c + k] = true;
          if (len === 3 && k === 1) {
            parts.push(drawMarkerDot(offsetX + (c + k + 0.5) * S, cy, penW, inkColor, 0.85));
          }
        }
        continue;
      }

      // 3. Isolated single cell -> adorable uniform-weight mini doodle icon!
      const ox = cx + wobbleRange(rand, S * 0.04);
      const oy = cy + wobbleRange(rand, S * 0.04);
      const roll = rand();
      if (roll < 0.28) {
        parts.push(drawMiniHeart(ox, oy, S, penW, inkColor));
      } else if (roll < 0.48) {
        parts.push(drawSparkle(ox, oy, S, penW, inkColor));
      } else if (roll < 0.65) {
        parts.push(drawAsterisk(ox, oy, S, penW, inkColor, rand));
      } else if (roll < 0.82) {
        parts.push(drawStar(ox, oy, S, penW, inkColor, rand));
      } else {
        parts.push(drawMarkerDot(ox, oy, penW, inkColor, 1.0));
      }
      visited[r][c] = true;
    }
  }

  return `<g class="doodle-micro-layer">${parts.join('')}</g>`;
}
