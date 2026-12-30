import { fmt, handRoundedRectPath, wobbleRange, type RandFn } from './prng';
import type { FinderStyle } from './types';

function renderHeartInner(cx: number, cy: number, size: number, inkColor: string, rand: RandFn, amp: number): string {
  const s = size * 0.52;
  const w = () => wobbleRange(rand, amp * 0.3);
  const d = [
    `M ${fmt(cx + w())} ${fmt(cy + s * 0.96 + w())}`,
    `C ${fmt(cx - s * 1.18 + w())} ${fmt(cy + s * 0.38 + w())} ${fmt(cx - s * 1.2 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx - s * 0.5 + w())} ${fmt(cy - s * 0.94 + w())}`,
    `C ${fmt(cx - s * 0.18 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx - s * 0.04 + w())} ${fmt(cy - s * 0.78 + w())} ${fmt(cx + w())} ${fmt(cy - s * 0.74 + w())}`,
    `C ${fmt(cx + s * 0.04 + w())} ${fmt(cy - s * 0.78 + w())} ${fmt(cx + s * 0.18 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx + s * 0.5 + w())} ${fmt(cy - s * 0.94 + w())}`,
    `C ${fmt(cx + s * 1.2 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx + s * 1.18 + w())} ${fmt(cy + s * 0.38 + w())} ${fmt(cx + w())} ${fmt(cy + s * 0.96 + w())}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${inkColor}" stroke="${inkColor}" stroke-width="${fmt(size * 0.08)}" stroke-linejoin="round"/>`;
}

/**
 * Reference-matched sleek Finder Patterns (stroked 0.82*S ring + 2.88*S inner block)
 * so corner borders harmonize cohesively with the unified marker doodle pen width!
 */
export function renderFinderPattern(
  x: number,
  y: number,
  modSize: number,
  style: FinderStyle,
  inkColor: string,
  bgColor: string,
  rand: RandFn,
  wobbleAmp: number
): string {
  const S = modSize;
  const amp = wobbleAmp * S * 0.38;
  const ringSw = 0.88 * S;
  const outer = handRoundedRectPath(x + 0.5 * S, y + 0.5 * S, 6 * S, 6 * S, 0.82 * S, rand, amp);
  const bgClear = handRoundedRectPath(x + 0.06 * S, y + 0.06 * S, 6.88 * S, 6.88 * S, 0.98 * S, rand, amp * 0.4);

  if (style === 'sketchy') {
    const outer2 = handRoundedRectPath(
      x + 0.52 * S,
      y + 0.48 * S,
      5.96 * S,
      6.04 * S,
      0.92 * S,
      rand,
      amp * 1.3
    );
    const inner = handRoundedRectPath(x + 2.04 * S, y + 2.04 * S, 2.92 * S, 2.92 * S, 0.54 * S, rand, amp * 0.9);
    return [
      `<path d="${bgClear}" fill="${bgColor}" />`,
      `<path d="${outer}" fill="none" stroke="${inkColor}" stroke-width="${fmt(ringSw)}" stroke-linejoin="round" />`,
      `<path d="${outer2}" fill="none" stroke="${inkColor}" stroke-width="${fmt(0.22 * S)}" stroke-linejoin="round" opacity="0.82" />`,
      `<path d="${inner}" fill="${inkColor}" />`,
    ].join('');
  }

  if (style === 'heart') {
    const heart = renderHeartInner(x + 3.5 * S, y + 3.54 * S, 2.98 * S, inkColor, rand, amp);
    const coreAnchor = `<circle cx="${fmt(x + 3.5 * S)}" cy="${fmt(y + 3.5 * S)}" r="${fmt(0.8 * S)}" fill="${inkColor}" />`;
    return [
      `<path d="${bgClear}" fill="${bgColor}" />`,
      `<path d="${outer}" fill="none" stroke="${inkColor}" stroke-width="${fmt(ringSw)}" stroke-linejoin="round" />`,
      heart,
      coreAnchor,
    ].join('');
  }

  // Default 'rounded' — reference-proportioned sleek hand-drawn rounded squares
  const inner = handRoundedRectPath(x + 2.04 * S, y + 2.04 * S, 2.92 * S, 2.92 * S, 0.52 * S, rand, amp * 0.65);
  return [
    `<path d="${bgClear}" fill="${bgColor}" />`,
    `<path d="${outer}" fill="none" stroke="${inkColor}" stroke-width="${fmt(ringSw)}" stroke-linejoin="round" />`,
    `<path d="${inner}" fill="${inkColor}" />`,
  ].join('');
}

/**
 * Reference-matched sleek Alignment Pattern (stroked 0.74*S ring + central 0.52*S dot + cute sun dashes!)
 */
export function renderAlignmentPattern(
  centerX: number,
  centerY: number,
  modSize: number,
  penW: number,
  inkColor: string,
  bgColor: string,
  rand: RandFn,
  wobbleAmp: number,
  rayAngles: number[] = []
): string {
  const S = modSize;
  const amp = wobbleAmp * S * 0.35;
  const ringSw = 0.8 * S;
  const bgClear = handRoundedRectPath(centerX - 2.4 * S, centerY - 2.4 * S, 4.8 * S, 4.8 * S, 0.72 * S, rand, amp * 0.4);
  const outer = handRoundedRectPath(centerX - 2 * S, centerY - 2 * S, 4 * S, 4 * S, 0.55 * S, rand, amp);
  const dot = `<circle cx="${fmt(centerX)}" cy="${fmt(centerY)}" r="${fmt(0.54 * S)}" fill="${inkColor}" />`;

  const rays = rayAngles
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const r1 = 2.88 * S;
      const r2 = 3.55 * S;
      return `<line x1="${fmt(centerX + Math.cos(rad) * r1)}" y1="${fmt(centerY + Math.sin(rad) * r1)}" x2="${fmt(centerX + Math.cos(rad) * r2)}" y2="${fmt(centerY + Math.sin(rad) * r2)}" stroke="${inkColor}" stroke-width="${fmt(penW * 0.92)}" stroke-linecap="round" />`;
    })
    .join('');

  return [
    rays,
    `<path d="${bgClear}" fill="${bgColor}" />`,
    `<path d="${outer}" fill="none" stroke="${inkColor}" stroke-width="${fmt(ringSw)}" stroke-linejoin="round" />`,
    dot,
  ].join('');
}
