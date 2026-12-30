import { escapeXml, fmt, wobblePolyline, type Point, type RandFn } from './prng';

interface GlyphDef {
  w: number;
  strokes: Array<Array<[number, number]>>;
}

// Smooth playful hand-lettered rounded marker font matching the reference letschips.xyz charm
const HAND_GLYPHS: Record<string, GlyphDef> = {
  a: {
    w: 0.62,
    strokes: [
      [[0.16, 0.44], [0.34, 0.34], [0.5, 0.42], [0.52, 0.94]],
      [[0.51, 0.63], [0.28, 0.6], [0.12, 0.72], [0.15, 0.91], [0.36, 0.95], [0.52, 0.84]],
    ],
  },
  b: {
    w: 0.62,
    strokes: [
      [[0.15, 0.08], [0.14, 0.96]],
      [[0.15, 0.56], [0.32, 0.37], [0.5, 0.47], [0.53, 0.76], [0.38, 0.95], [0.15, 0.89]],
    ],
  },
  c: {
    w: 0.58,
    strokes: [
      [[0.5, 0.46], [0.36, 0.34], [0.16, 0.44], [0.11, 0.68], [0.18, 0.9], [0.38, 0.96], [0.52, 0.84]],
    ],
  },
  d: {
    w: 0.62,
    strokes: [
      [[0.5, 0.08], [0.52, 0.96]],
      [[0.51, 0.56], [0.35, 0.37], [0.14, 0.48], [0.11, 0.76], [0.26, 0.95], [0.51, 0.88]],
    ],
  },
  e: {
    w: 0.6,
    strokes: [
      [[0.12, 0.66], [0.51, 0.62], [0.49, 0.42], [0.32, 0.33], [0.14, 0.46], [0.11, 0.73], [0.22, 0.93], [0.42, 0.95], [0.52, 0.86]],
    ],
  },
  f: {
    w: 0.44,
    strokes: [
      [[0.4, 0.14], [0.26, 0.09], [0.18, 0.25], [0.19, 0.95]],
      [[0.07, 0.44], [0.37, 0.42]],
    ],
  },
  g: {
    w: 0.62,
    strokes: [
      [[0.5, 0.48], [0.33, 0.35], [0.13, 0.48], [0.12, 0.76], [0.29, 0.9], [0.5, 0.78]],
      [[0.51, 0.39], [0.51, 1.06], [0.4, 1.24], [0.18, 1.24], [0.11, 1.12]],
    ],
  },
  h: {
    w: 0.6,
    strokes: [
      [[0.14, 0.08], [0.13, 0.95]],
      [[0.14, 0.56], [0.3, 0.36], [0.46, 0.43], [0.5, 0.65], [0.51, 0.95]],
    ],
  },
  i: {
    w: 0.29,
    strokes: [
      [[0.145, 0.39], [0.145, 0.95]],
      [[0.145, 0.15], [0.155, 0.16]],
    ],
  },
  j: {
    w: 0.36,
    strokes: [
      [[0.22, 0.38], [0.22, 1.08], [0.14, 1.24], [0.02, 1.18]],
      [[0.22, 0.15], [0.23, 0.16]],
    ],
  },
  k: {
    w: 0.56,
    strokes: [
      [[0.14, 0.08], [0.14, 0.95]],
      [[0.46, 0.38], [0.16, 0.66], [0.49, 0.95]],
    ],
  },
  l: {
    w: 0.29,
    strokes: [[[0.14, 0.08], [0.14, 0.87], [0.23, 0.95]]],
  },
  m: {
    w: 0.82,
    strokes: [
      [[0.1, 0.39], [0.1, 0.95]],
      [[0.1, 0.55], [0.24, 0.36], [0.39, 0.45], [0.41, 0.94]],
      [[0.41, 0.55], [0.56, 0.36], [0.7, 0.45], [0.73, 0.94]],
    ],
  },
  n: {
    w: 0.6,
    strokes: [
      [[0.14, 0.39], [0.14, 0.95]],
      [[0.14, 0.56], [0.3, 0.35], [0.46, 0.43], [0.5, 0.95]],
    ],
  },
  o: {
    w: 0.62,
    strokes: [
      [[0.31, 0.34], [0.14, 0.46], [0.11, 0.71], [0.22, 0.93], [0.42, 0.94], [0.53, 0.74], [0.5, 0.47], [0.31, 0.34]],
    ],
  },
  p: {
    w: 0.62,
    strokes: [
      [[0.15, 0.38], [0.14, 1.24]],
      [[0.15, 0.5], [0.33, 0.35], [0.5, 0.46], [0.53, 0.75], [0.37, 0.94], [0.15, 0.87]],
    ],
  },
  q: {
    w: 0.62,
    strokes: [
      [[0.51, 0.38], [0.51, 1.24]],
      [[0.5, 0.5], [0.33, 0.35], [0.13, 0.48], [0.11, 0.76], [0.27, 0.94], [0.5, 0.86]],
    ],
  },
  r: {
    w: 0.44,
    strokes: [
      [[0.14, 0.39], [0.14, 0.95]],
      [[0.14, 0.58], [0.25, 0.39], [0.38, 0.37], [0.42, 0.46]],
    ],
  },
  s: {
    w: 0.56,
    strokes: [
      [[0.46, 0.45], [0.31, 0.34], [0.14, 0.42], [0.14, 0.57], [0.3, 0.65], [0.46, 0.72], [0.46, 0.88], [0.29, 0.96], [0.12, 0.86]],
    ],
  },
  t: {
    w: 0.45,
    strokes: [
      [[0.22, 0.14], [0.22, 0.85], [0.31, 0.96], [0.4, 0.9]],
      [[0.06, 0.4], [0.39, 0.38]],
    ],
  },
  u: {
    w: 0.6,
    strokes: [
      [[0.13, 0.38], [0.12, 0.79], [0.24, 0.95], [0.41, 0.91], [0.5, 0.72]],
      [[0.5, 0.38], [0.51, 0.95]],
    ],
  },
  v: {
    w: 0.56,
    strokes: [[[0.08, 0.39], [0.28, 0.95], [0.49, 0.39]]],
  },
  w: {
    w: 0.78,
    strokes: [[[0.08, 0.39], [0.21, 0.94], [0.39, 0.52], [0.57, 0.94], [0.71, 0.39]]],
  },
  x: {
    w: 0.56,
    strokes: [
      [[0.1, 0.39], [0.47, 0.94]],
      [[0.46, 0.39], [0.1, 0.95]],
    ],
  },
  y: {
    w: 0.58,
    strokes: [
      [[0.1, 0.39], [0.22, 0.83], [0.39, 0.89], [0.5, 0.68]],
      [[0.5, 0.39], [0.46, 1.05], [0.33, 1.24], [0.15, 1.21]],
    ],
  },
  z: {
    w: 0.56,
    strokes: [[[0.1, 0.4], [0.47, 0.39], [0.11, 0.94], [0.48, 0.92]]],
  },
  '0': {
    w: 0.6,
    strokes: [[[0.3, 0.14], [0.13, 0.33], [0.12, 0.74], [0.29, 0.95], [0.47, 0.78], [0.48, 0.34], [0.3, 0.14]]],
  },
  '1': {
    w: 0.42,
    strokes: [
      [[0.1, 0.3], [0.24, 0.14], [0.24, 0.94]],
      [[0.1, 0.94], [0.36, 0.94]],
    ],
  },
  '2': {
    w: 0.58,
    strokes: [[[0.12, 0.3], [0.29, 0.13], [0.48, 0.27], [0.45, 0.49], [0.12, 0.93], [0.49, 0.93]]],
  },
  '3': {
    w: 0.58,
    strokes: [[[0.13, 0.24], [0.32, 0.13], [0.47, 0.28], [0.42, 0.49], [0.25, 0.52], [0.46, 0.63], [0.48, 0.85], [0.28, 0.96], [0.11, 0.84]]],
  },
  '4': {
    w: 0.6,
    strokes: [[[0.4, 0.94], [0.4, 0.14], [0.1, 0.67], [0.52, 0.66]]],
  },
  '5': {
    w: 0.58,
    strokes: [[[0.46, 0.15], [0.15, 0.16], [0.13, 0.52], [0.34, 0.47], [0.49, 0.62], [0.47, 0.87], [0.26, 0.96], [0.11, 0.86]]],
  },
  '6': {
    w: 0.58,
    strokes: [[[0.44, 0.18], [0.24, 0.19], [0.12, 0.49], [0.13, 0.83], [0.31, 0.96], [0.48, 0.8], [0.46, 0.58], [0.27, 0.51], [0.12, 0.64]]],
  },
  '7': {
    w: 0.56,
    strokes: [[[0.1, 0.16], [0.48, 0.15], [0.24, 0.94]]],
  },
  '8': {
    w: 0.58,
    strokes: [[[0.29, 0.51], [0.14, 0.36], [0.18, 0.16], [0.4, 0.16], [0.45, 0.36], [0.29, 0.51], [0.11, 0.7], [0.14, 0.9], [0.3, 0.96], [0.47, 0.87], [0.46, 0.65], [0.29, 0.51]]],
  },
  '9': {
    w: 0.58,
    strokes: [[[0.46, 0.43], [0.32, 0.57], [0.14, 0.48], [0.13, 0.25], [0.3, 0.13], [0.47, 0.28], [0.46, 0.71], [0.32, 0.95], [0.14, 0.9]]],
  },
  '.': {
    w: 0.28,
    strokes: [[[0.14, 0.88], [0.15, 0.89]]],
  },
  '-': {
    w: 0.46,
    strokes: [[[0.08, 0.64], [0.38, 0.63]]],
  },
  '_': {
    w: 0.52,
    strokes: [[[0.06, 0.96], [0.46, 0.95]]],
  },
  '/': {
    w: 0.42,
    strokes: [[[0.36, 0.14], [0.08, 0.96]]],
  },
  ':': {
    w: 0.28,
    strokes: [
      [[0.14, 0.48], [0.15, 0.49]],
      [[0.14, 0.86], [0.15, 0.87]],
    ],
  },
  '@': {
    w: 0.78,
    strokes: [
      [[0.52, 0.48], [0.36, 0.42], [0.24, 0.56], [0.28, 0.76], [0.46, 0.74], [0.54, 0.5]],
      [[0.54, 0.46], [0.56, 0.78], [0.68, 0.74], [0.7, 0.44], [0.52, 0.2], [0.24, 0.2], [0.09, 0.5], [0.14, 0.83], [0.4, 0.96], [0.66, 0.88]],
    ],
  },
  '!': {
    w: 0.28,
    strokes: [
      [[0.14, 0.14], [0.14, 0.68]],
      [[0.14, 0.9], [0.15, 0.91]],
    ],
  },
  '?': {
    w: 0.52,
    strokes: [
      [[0.11, 0.3], [0.27, 0.14], [0.43, 0.28], [0.38, 0.48], [0.26, 0.58], [0.26, 0.72]],
      [[0.26, 0.9], [0.27, 0.91]],
    ],
  },
  '~': {
    w: 0.56,
    strokes: [[[0.06, 0.64], [0.19, 0.52], [0.35, 0.72], [0.5, 0.56]]],
  },
  '+': {
    w: 0.52,
    strokes: [
      [[0.26, 0.38], [0.26, 0.84]],
      [[0.07, 0.61], [0.45, 0.61]],
    ],
  },
  '#': {
    w: 0.62,
    strokes: [
      [[0.24, 0.2], [0.16, 0.9]],
      [[0.46, 0.2], [0.38, 0.9]],
      [[0.06, 0.44], [0.56, 0.42]],
      [[0.04, 0.7], [0.54, 0.68]],
    ],
  },
  '&': {
    w: 0.62,
    strokes: [[[0.5, 0.92], [0.16, 0.44], [0.22, 0.2], [0.42, 0.22], [0.42, 0.44], [0.12, 0.74], [0.22, 0.94], [0.42, 0.86], [0.54, 0.62]]],
  },
  ' ': {
    w: 0.34,
    strokes: [],
  },
};

function getGlyph(ch: string): GlyphDef {
  if (HAND_GLYPHS[ch]) return HAND_GLYPHS[ch];
  const lower = ch.toLowerCase();
  if (HAND_GLYPHS[lower]) return HAND_GLYPHS[lower];
  return HAND_GLYPHS[' '];
}

export function isAsciiHandText(text: string): boolean {
  for (const ch of text) {
    if (!HAND_GLYPHS[ch] && !HAND_GLYPHS[ch.toLowerCase()]) {
      return false;
    }
  }
  return true;
}

export function measureHandTextUnits(text: string): number {
  const chars = Array.from(text);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += getGlyph(chars[i]).w + (i < chars.length - 1 ? 0.13 : 0);
  }
  return Math.max(total, 0.5);
}

/**
 * Renders hand-drawn lettering centered at (cx, cy) using the exact unified marker pen width.
 */
export function renderHandTextSvg(
  text: string,
  cx: number,
  cy: number,
  maxWidth: number,
  maxHeight: number,
  inkColor: string,
  bgColor: string,
  penW: number,
  rand: RandFn,
  wobbleAmp: number
): { svg: string; renderedW: number; renderedH: number } {
  const trimmed = text.trim();
  if (!trimmed) return { svg: '', renderedW: 0, renderedH: 0 };

  const strokeW = Math.max(3, penW * 0.94);
  const haloW = strokeW + penW * 1.12;

  if (isAsciiHandText(trimmed)) {
    const units = measureHandTextUnits(trimmed);
    const scaleByW = maxWidth / units;
    const scaleByH = maxHeight / 1.1;
    const fontH = Math.min(scaleByW, scaleByH);
    const totalW = units * fontH;
    const startX = cx - totalW / 2;
    const topY = cy - fontH * 0.58;

    const paths: string[] = [];
    let cursorX = startX;
    for (const ch of Array.from(trimmed)) {
      const glyph = getGlyph(ch);
      const isUpper = ch >= 'A' && ch <= 'Z';
      const yScale = isUpper ? 1.05 : 1.0;
      const yShift = isUpper ? -0.04 * fontH : 0;
      for (const stroke of glyph.strokes) {
        const pts: Point[] = stroke.map(([px, py]) => ({
          x: cursorX + px * fontH,
          y: topY + yShift + py * fontH * yScale,
        }));
        const d = wobblePolyline(pts, rand, wobbleAmp * fontH * 0.14, false, false);
        paths.push(d);
      }
      cursorX += (glyph.w + 0.13) * fontH;
    }

    const haloEls = paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${bgColor}" stroke-width="${fmt(haloW)}" stroke-linecap="round" stroke-linejoin="round" />`
      )
      .join('');
    const inkEls = paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${inkColor}" stroke-width="${fmt(strokeW)}" stroke-linecap="round" stroke-linejoin="round" />`
      )
      .join('');

    return {
      svg: `<g class="doodle-hand-text">${haloEls}${inkEls}</g>`,
      renderedW: totalW + haloW * 0.9,
      renderedH: fontH * 1.18 + haloW * 0.52,
    };
  }

  // Fallback for CJK / Emoji / non-ASCII text
  const charCount = Math.max(1, Array.from(trimmed).length);
  const estUnits = Array.from(trimmed).reduce((acc, ch) => acc + (ch.charCodeAt(0) > 255 ? 1.05 : 0.62), 0);
  const fontSize = Math.min(maxHeight * 0.86, maxWidth / Math.max(estUnits, charCount * 0.6));
  const renderedW = Math.min(maxWidth, estUnits * fontSize) + haloW * 0.9;
  const renderedH = fontSize * 1.38 + penW * 0.6;
  const escaped = escapeXml(trimmed);

  const svg = `<g class="doodle-cjk-text">
    <text x="${fmt(cx)}" y="${fmt(cy + fontSize * 0.34)}" text-anchor="middle"
      font-family="'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',system-ui,sans-serif"
      font-size="${fmt(fontSize)}" font-weight="800" letter-spacing="0.04em"
      fill="${inkColor}" stroke="${bgColor}" stroke-width="${fmt(haloW * 0.8)}"
      stroke-linejoin="round" stroke-linecap="round" paint-order="stroke">${escaped}</text>
  </g>`;

  return { svg, renderedW, renderedH };
}
