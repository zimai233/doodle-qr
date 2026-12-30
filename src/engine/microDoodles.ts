import { fmt, wobbleRange, type RandFn } from './prng';
import type { QRMatrixData } from './types';

function drawMiniHeart(cx: number, cy: number, S: number, penW: number, ink: string): string {
  const r = S * 0.36;
  const d = [
    `M ${fmt(cx)} ${fmt(cy + r * 0.96)}`,
    `C ${fmt(cx - r * 1.4)} ${fmt(cy + r * 0.16)} ${fmt(cx - r * 1.25)} ${fmt(cy - r * 1.0)} ${fmt(cx - r * 0.5)} ${fmt(cy - r * 0.94)}`,
    `C ${fmt(cx - r * 0.15)} ${fmt(cy - r * 0.9)} ${fmt(cx)} ${fmt(cy - r * 0.52)} ${fmt(cx)} ${fmt(cy - r * 0.45)}`,
    `C ${fmt(cx)} ${fmt(cy - r * 0.52)} ${fmt(cx + r * 0.15)} ${fmt(cy - r * 0.9)} ${fmt(cx + r * 0.5)} ${fmt(cy - r * 0.94)}`,
    `C ${fmt(cx + r * 1.25)} ${fmt(cy - r * 1.0)} ${fmt(cx + r * 1.4)} ${fmt(cy + r * 0.16)} ${fmt(cx)} ${fmt(cy + r * 0.96)}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.22)}" stroke-linejoin="round" />`;
}

function drawSparkle(cx: number, cy: number, S: number, penW: number, ink: string): string {
  const rOut = S * 0.48;
  const rIn = S * 0.23;
  const d = [
    `M ${fmt(cx)} ${fmt(cy - rOut)}`,
    `Q ${fmt(cx + rIn * 0.45)} ${fmt(cy - rIn * 0.45)} ${fmt(cx + rOut)} ${fmt(cy)}`,
    `Q ${fmt(cx + rIn * 0.45)} ${fmt(cy + rIn * 0.45)} ${fmt(cx)} ${fmt(cy + rOut)}`,
    `Q ${fmt(cx - rIn * 0.45)} ${fmt(cy + rIn * 0.45)} ${fmt(cx - rOut)} ${fmt(cy)}`,
    `Q ${fmt(cx - rIn * 0.45)} ${fmt(cy - rIn * 0.45)} ${fmt(cx)} ${fmt(cy - rOut)}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.18)}" stroke-linejoin="round" />`;
}

function drawAsterisk(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const r = S * 0.36;
  const rot = (rand() - 0.5) * 0.45;
  const sw = penW * 0.52;
  const lines: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI) / 3;
    lines.push(
      `<line x1="${fmt(cx - Math.cos(a) * r)}" y1="${fmt(cy - Math.sin(a) * r)}" x2="${fmt(cx + Math.cos(a) * r)}" y2="${fmt(cy + Math.sin(a) * r)}" stroke="${ink}" stroke-width="${fmt(sw)}" stroke-linecap="round" />`
    );
  }
  return `${lines.join('')}<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(penW * 0.38)}" fill="${ink}" />`;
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
  return `<path d="${pts.join(' ')} Z" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.16)}" stroke-linejoin="round" />`;
}

function drawFlowerDot(cx: number, cy: number, S: number, ink: string, rand: RandFn): string {
  const rot = rand() * Math.PI;
  const dist = S * 0.21;
  const pr = S * 0.19;
  const parts: string[] = [`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(S * 0.26)}" fill="${ink}" />`];
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2;
    parts.push(`<circle cx="${fmt(cx + Math.cos(a) * dist)}" cy="${fmt(cy + Math.sin(a) * dist)}" r="${fmt(pr)}" fill="${ink}" />`);
  }
  return parts.join('');
}

function drawTinySquiggle(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const w = S * 0.34;
  const h = S * 0.18 * (rand() < 0.5 ? 1 : -1);
  return `<path d="M ${fmt(cx - w)} ${fmt(cy)} Q ${fmt(cx - w * 0.5)} ${fmt(cy - h)} ${fmt(cx)} ${fmt(cy)} Q ${fmt(cx + w * 0.5)} ${fmt(cy + h)} ${fmt(cx + w)} ${fmt(cy)}" fill="none" stroke="${ink}" stroke-width="${fmt(penW * 0.65)}" stroke-linecap="round" />`;
}

function drawMarkerDot(cx: number, cy: number, r: number, ink: string): string {
  return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${ink}" />`;
}

/**
 * Renders bold uniform-stroke sketchbook gap charms (hearts, sparkles, asterisks, stars,
 * flowers, tiny squiggles) ONLY in the open margins outside doodles!
 * At healLevel 0 and 1, NEVER stamps ugly stray dots inside hero doodles or center lettering!
 */
export function renderQArtDeltaAccents(
  matrix: QRMatrixData,
  skipMask: boolean[][],
  collageInkMask: boolean[][] | null,
  heroModuleMask: boolean[][],
  bannerModuleMask: boolean[][],
  inkColor: string,
  bgColor: string,
  penW: number,
  modSize: number,
  offsetX: number,
  offsetY: number,
  rand: RandFn,
  healLevel: number
): string {
  const size = matrix.size;
  const S = modSize;
  const parts: string[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (skipMask[r][c]) continue;
      const cx = offsetX + (c + 0.5) * S;
      const cy = offsetY + (r + 0.5) * S;
      const qrDark = matrix.modules[r][c];
      const inkHit = collageInkMask ? collageInkMask[r][c] : false;
      const insideHero = heroModuleMask[r][c];
      const insideBanner = bannerModuleMask[r][c];

      // Timing patterns (row 6 / col 6): crisp alternating uniform charms for rock-solid V5 grid lock
      if (r === 6 || c === 6) {
        if (qrDark) {
          if (insideBanner && healLevel === 0) continue;
          const tRoll = rand();
          if (healLevel >= 3) {
            parts.push(drawMarkerDot(cx, cy, healLevel >= 4 ? S * 0.42 : S * 0.36, inkColor));
          } else if (tRoll < 0.38) {
            parts.push(drawMiniHeart(cx, cy, S * 0.92, penW, inkColor));
          } else if (tRoll < 0.7) {
            parts.push(drawSparkle(cx, cy, S * 0.92, penW, inkColor));
          } else {
            parts.push(drawMarkerDot(cx, cy, S * 0.36, inkColor));
          }
        } else if (inkHit && healLevel >= 1) {
          parts.push(drawMarkerDot(cx, cy, healLevel >= 4 ? S * 0.42 : S * 0.32, bgColor));
        }
        continue;
      }

      if (qrDark) {
        // Keep ALL 16 hero doodles and `letschips.xyz` 100% spotless at Level 0 & Level 1!
        if ((insideHero || insideBanner) && healLevel <= 1) {
          continue;
        }
        if (inkHit && healLevel <= 1) {
          continue;
        }

        if (insideHero || insideBanner) {
          // Minimal fallback ONLY at Level 2+ for extreme edge cases (e.g. long text + low contrast)
          const dotR =
            healLevel >= 5 ? S * 0.48 : healLevel >= 4 ? S * 0.4 : healLevel === 3 ? S * 0.34 : S * 0.26;
          parts.push(drawMarkerDot(cx, cy, dotR, inkColor));
          continue;
        }

        // Open background gaps: bold uniform-stroke adorable charms (NO plain dot rows!)
        const ox = cx + wobbleRange(rand, S * 0.04);
        const oy = cy + wobbleRange(rand, S * 0.04);
        const charmScale = healLevel >= 2 ? 1.05 : 0.98;
        const roll = rand();
        if (roll < 0.32) {
          parts.push(drawMiniHeart(ox, oy, S * charmScale, penW, inkColor));
        } else if (roll < 0.56) {
          parts.push(drawSparkle(ox, oy, S * charmScale, penW, inkColor));
        } else if (roll < 0.76) {
          parts.push(drawAsterisk(ox, oy, S * charmScale, penW, inkColor, rand));
        } else if (roll < 0.92) {
          parts.push(drawStar(ox, oy, S * charmScale, penW, inkColor, rand));
        } else if (roll < 0.96) {
          parts.push(drawFlowerDot(ox, oy, S * charmScale, inkColor, rand));
        } else {
          parts.push(drawTinySquiggle(ox, oy, S * charmScale, penW, inkColor, rand));
        }

        if (healLevel >= 3) {
          parts.push(
            drawMarkerDot(cx, cy, healLevel >= 5 ? S * 0.48 : healLevel >= 4 ? S * 0.4 : S * 0.32, inkColor)
          );
        }
      } else if (inkHit && healLevel >= 1) {
        // Never chew up center lettering at Level 1!
        if (insideBanner && healLevel === 1) continue;
        const breakR =
          healLevel >= 5
            ? S * 0.48
            : healLevel >= 4
              ? S * 0.42
              : healLevel === 3
                ? S * 0.34
                : healLevel === 2
                  ? S * 0.28
                  : S * 0.24;
        parts.push(drawMarkerDot(cx, cy, breakR, bgColor));
      }
    }
  }

  return `<g class="doodle-confetti-layer">${parts.join('')}</g>`;
}
