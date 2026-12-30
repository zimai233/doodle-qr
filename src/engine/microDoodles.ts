import { fmt, wobbleRange, type RandFn } from './prng';
import type { QRMatrixData } from './types';

function drawMiniHeart(cx: number, cy: number, S: number, penW: number, ink: string): string {
  const r = S * 0.34;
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
  return `<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${fmt(penW * 0.18)}" stroke-linejoin="round" />`;
}

function drawAsterisk(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const r = S * 0.34;
  const rot = (rand() - 0.5) * 0.45;
  const sw = penW * 0.54;
  const lines: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI) / 3;
    lines.push(
      `<line x1="${fmt(cx - Math.cos(a) * r)}" y1="${fmt(cy - Math.sin(a) * r)}" x2="${fmt(cx + Math.cos(a) * r)}" y2="${fmt(cy + Math.sin(a) * r)}" stroke="${ink}" stroke-width="${fmt(sw)}" stroke-linecap="round" />`
    );
  }
  return `${lines.join('')}<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(penW * 0.4)}" fill="${ink}" />`;
}

function drawStar(cx: number, cy: number, S: number, penW: number, ink: string, rand: RandFn): string {
  const rot = (rand() - 0.5) * 0.35;
  const rOut = S * 0.42;
  const rIn = S * 0.24;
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
  const dist = S * 0.2;
  const pr = S * 0.19;
  const parts: string[] = [`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(S * 0.26)}" fill="${ink}" />`];
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2;
    parts.push(`<circle cx="${fmt(cx + Math.cos(a) * dist)}" cy="${fmt(cy + Math.sin(a) * dist)}" r="${fmt(pr)}" fill="${ink}" />`);
  }
  return parts.join('');
}

function drawMarkerDot(cx: number, cy: number, r: number, ink: string): string {
  return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${ink}" />`;
}

/**
 * Renders adorable uniform-pen sketchbook confetti charms (hearts, sparkles, asterisks,
 * stars, flowers, tiny dots) ONLY on `qr === true` cells not already covered by our big collage!
 * ZERO boring straight line strips ("全是线")!
 */
export function renderQArtDeltaAccents(
  matrix: QRMatrixData,
  skipMask: boolean[][],
  collageInkMask: boolean[][] | null,
  heroModuleMask: boolean[][],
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

      // Timing patterns (row 6 / col 6): crisp dots & occasional hearts/sparkles for rock-solid lock
      if (r === 6 || c === 6) {
        if (qrDark) {
          parts.push(drawMarkerDot(cx, cy, healLevel >= 4 ? S * 0.42 : S * 0.34, inkColor));
        } else if (inkHit) {
          parts.push(drawMarkerDot(cx, cy, healLevel >= 4 ? S * 0.4 : S * 0.3, bgColor));
        }
        continue;
      }

      if (qrDark) {
        if (inkHit && healLevel === 0) {
          // Already covered naturally by a cute collage stroke!
          continue;
        }
        if (insideHero) {
          // Inside a big cute illustration: add gentle sprinkle/dot matching the art!
          const dotR =
            healLevel >= 4
              ? S * 0.41
              : healLevel === 3
                ? S * 0.37
                : healLevel === 2
                  ? S * 0.33
                  : healLevel === 1
                    ? S * 0.29
                    : S * 0.26;
          parts.push(drawMarkerDot(cx, cy, dotR, inkColor));
        } else {
          // Open background gap around big doodles: adorable mini sketchbook charms!
          const ox = cx + wobbleRange(rand, S * 0.04);
          const oy = cy + wobbleRange(rand, S * 0.04);
          const charmScale = healLevel >= 2 ? 1.06 : 0.96;
          const roll = rand();
          if (roll < 0.28) {
            parts.push(drawMiniHeart(ox, oy, S * charmScale, penW, inkColor));
          } else if (roll < 0.52) {
            parts.push(drawSparkle(ox, oy, S * charmScale, penW, inkColor));
          } else if (roll < 0.70) {
            parts.push(drawAsterisk(ox, oy, S * charmScale, penW, inkColor, rand));
          } else if (roll < 0.84) {
            parts.push(drawStar(ox, oy, S * charmScale, penW, inkColor, rand));
          } else if (roll < 0.91) {
            parts.push(drawFlowerDot(ox, oy, S * charmScale, inkColor, rand));
          } else {
            parts.push(drawMarkerDot(ox, oy, S * 0.32 * charmScale, inkColor));
          }
          // Subtle center core dot on higher heal passes keeps blurry camera sampling rock-solid
          if (healLevel >= 2) {
            parts.push(
              drawMarkerDot(cx, cy, healLevel >= 4 ? S * 0.4 : healLevel === 3 ? S * 0.35 : S * 0.29, inkColor)
            );
          }
        }
      } else if (inkHit && healLevel >= 1) {
        // Subtle sketchy marker break ONLY on cells where qr=false collides with a stroke center!
        // Keeps ALL 15–18 big cute doodles & center lettering 100% intact and recognizable!
        const breakR =
          healLevel >= 4 ? S * 0.4 : healLevel === 3 ? S * 0.34 : healLevel === 2 ? S * 0.3 : S * 0.25;
        parts.push(drawMarkerDot(cx, cy, breakR, bgColor));
      }
    }
  }

  return `<g class="doodle-confetti-layer">${parts.join('')}</g>`;
}
