import { fmt, handRoundedRectPath, wobbleRange, type RandFn } from './prng';
import type { FinderStyle } from './types';

function renderHeartInner(cx: number, cy: number, size: number, inkColor: string, rand: RandFn, amp: number): string {
  // Plump heart proportioned to keep QR 1:1:3:1:1 horizontal & vertical scanline ratios intact
  const s = size * 0.52;
  const w = () => wobbleRange(rand, amp * 0.32);
  const d = [
    `M ${fmt(cx + w())} ${fmt(cy + s * 0.96 + w())}`,
    `C ${fmt(cx - s * 1.18 + w())} ${fmt(cy + s * 0.38 + w())} ${fmt(cx - s * 1.2 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx - s * 0.5 + w())} ${fmt(cy - s * 0.94 + w())}`,
    `C ${fmt(cx - s * 0.18 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx - s * 0.04 + w())} ${fmt(cy - s * 0.78 + w())} ${fmt(cx + w())} ${fmt(cy - s * 0.74 + w())}`,
    `C ${fmt(cx + s * 0.04 + w())} ${fmt(cy - s * 0.78 + w())} ${fmt(cx + s * 0.18 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx + s * 0.5 + w())} ${fmt(cy - s * 0.94 + w())}`,
    `C ${fmt(cx + s * 1.2 + w())} ${fmt(cy - s * 0.94 + w())} ${fmt(cx + s * 1.18 + w())} ${fmt(cy + s * 0.38 + w())} ${fmt(cx + w())} ${fmt(cy + s * 0.96 + w())}`,
    'Z',
  ].join(' ');
  return `<path d="${d}" fill="${inkColor}" stroke="${inkColor}" stroke-width="${fmt(size * 0.09)}" stroke-linejoin="round"/>`;
}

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
  const amp = wobbleAmp * S * 0.45;
  const outer = handRoundedRectPath(x, y, 7 * S, 7 * S, 0.92 * S, rand, amp);
  const middle = handRoundedRectPath(x + S, y + S, 5 * S, 5 * S, 0.7 * S, rand, amp * 0.7);

  if (style === 'sketchy') {
    const outer2 = handRoundedRectPath(
      x + 0.04 * S,
      y - 0.03 * S,
      6.92 * S,
      7.04 * S,
      1.05 * S,
      rand,
      amp * 1.3
    );
    const inner = handRoundedRectPath(x + 2 * S, y + 2 * S, 3 * S, 3 * S, 0.62 * S, rand, amp);
    return [
      `<path d="${outer}" fill="${inkColor}" />`,
      `<path d="${middle}" fill="${bgColor}" />`,
      `<path d="${outer2}" fill="none" stroke="${inkColor}" stroke-width="${fmt(0.26 * S)}" stroke-linejoin="round" opacity="0.85" />`,
      `<path d="${inner}" fill="${inkColor}" />`,
    ].join('');
  }

  if (style === 'heart') {
    const heart = renderHeartInner(x + 3.5 * S, y + 3.54 * S, 3.05 * S, inkColor, rand, amp);
    const coreAnchor = `<circle cx="${fmt(x + 3.5 * S)}" cy="${fmt(y + 3.5 * S)}" r="${fmt(0.82 * S)}" fill="${inkColor}" />`;
    return [
      `<path d="${outer}" fill="${inkColor}" />`,
      `<path d="${middle}" fill="${bgColor}" />`,
      heart,
      coreAnchor,
    ].join('');
  }

  // Default 'rounded' — smooth bold hand-drawn corners matching the reference image
  const inner = handRoundedRectPath(x + 2 * S, y + 2 * S, 3 * S, 3 * S, 0.6 * S, rand, amp * 0.7);
  return [
    `<path d="${outer}" fill="${inkColor}" />`,
    `<path d="${middle}" fill="${bgColor}" />`,
    `<path d="${inner}" fill="${inkColor}" />`,
  ].join('');
}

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
  const amp = wobbleAmp * S * 0.42;
  const x = centerX - 2.5 * S;
  const y = centerY - 2.5 * S;
  const outer = handRoundedRectPath(x, y, 5 * S, 5 * S, 0.75 * S, rand, amp);
  const middle = handRoundedRectPath(x + S, y + S, 3 * S, 3 * S, 0.5 * S, rand, amp * 0.6);
  const dot = `<circle cx="${fmt(centerX)}" cy="${fmt(centerY)}" r="${fmt(0.65 * S)}" fill="${inkColor}" />`;

  // Cute uniform-pen radiant sun dashes around the alignment square (only on valid dark neighbor spots!)
  const rays = rayAngles
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const r1 = 3.05 * S;
      const r2 = 3.72 * S;
      const x1 = centerX + Math.cos(rad) * r1;
      const y1 = centerY + Math.sin(rad) * r1;
      const x2 = centerX + Math.cos(rad) * r2;
      const y2 = centerY + Math.sin(rad) * r2;
      return `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${inkColor}" stroke-width="${fmt(penW * 0.92)}" stroke-linecap="round" />`;
    })
    .join('');

  return [
    rays,
    `<path d="${outer}" fill="${inkColor}" />`,
    `<path d="${middle}" fill="${bgColor}" />`,
    dot,
  ].join('');
}
