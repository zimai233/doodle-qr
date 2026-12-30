export type RandFn = () => number;

export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): RandFn {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

export interface Point {
  x: number;
  y: number;
}

export function wobbleRange(rand: RandFn, amp: number): number {
  return (rand() * 2 - 1) * amp;
}

/**
 * Converts a polyline into a smooth organic SVG path with gentle hand-drawn wobble.
 */
export function wobblePolyline(
  points: Point[],
  rand: RandFn,
  amp: number,
  closed = false,
  subdivide = true
): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${fmt(p.x)} ${fmt(p.y)} L ${fmt(p.x + 0.01)} ${fmt(p.y)}`;
  }

  const pts: Point[] = [];
  const total = closed ? points.length : points.length - 1;

  for (let i = 0; i < total; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    pts.push({
      x: a.x + wobbleRange(rand, amp),
      y: a.y + wobbleRange(rand, amp),
    });
    if (subdivide) {
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > amp * 3.5 && amp > 0) {
        const steps = Math.min(4, Math.max(1, Math.floor(dist / 22)));
        for (let s = 1; s <= steps; s++) {
          const t = s / (steps + 1);
          pts.push({
            x: a.x + (b.x - a.x) * t + wobbleRange(rand, amp * 0.85),
            y: a.y + (b.y - a.y) * t + wobbleRange(rand, amp * 0.85),
          });
        }
      }
    }
  }

  if (!closed) {
    const last = points[points.length - 1];
    pts.push({
      x: last.x + wobbleRange(rand, amp),
      y: last.y + wobbleRange(rand, amp),
    });
  }

  if (pts.length === 2) {
    return `M ${fmt(pts[0].x)} ${fmt(pts[0].y)} L ${fmt(pts[1].x)} ${fmt(pts[1].y)}`;
  }

  if (closed) {
    const firstMid = {
      x: (pts[pts.length - 1].x + pts[0].x) / 2,
      y: (pts[pts.length - 1].y + pts[0].y) / 2,
    };
    let d = `M ${fmt(firstMid.x)} ${fmt(firstMid.y)}`;
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const next = pts[(i + 1) % pts.length];
      const mid = { x: (cur.x + next.x) / 2, y: (cur.y + next.y) / 2 };
      d += ` Q ${fmt(cur.x)} ${fmt(cur.y)} ${fmt(mid.x)} ${fmt(mid.y)}`;
    }
    return `${d} Z`;
  }

  let d = `M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    const mid = { x: (cur.x + next.x) / 2, y: (cur.y + next.y) / 2 };
    d += ` Q ${fmt(cur.x)} ${fmt(cur.y)} ${fmt(mid.x)} ${fmt(mid.y)}`;
  }
  const end = pts[pts.length - 1];
  d += ` L ${fmt(end.x)} ${fmt(end.y)}`;
  return d;
}

/**
 * Hand-drawn rounded rectangle path (slightly organic edges, rock-solid geometry).
 */
export function handRoundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  rand: RandFn,
  amp: number
): string {
  const cr = Math.min(r, w / 2, h / 2);
  const wv = () => wobbleRange(rand, amp);
  const mx = x + w / 2;
  const my = y + h / 2;

  return [
    `M ${fmt(x + cr + wv())} ${fmt(y + wv())}`,
    `Q ${fmt(mx + wv())} ${fmt(y + wv() * 1.1)} ${fmt(x + w - cr + wv())} ${fmt(y + wv())}`,
    `Q ${fmt(x + w + wv())} ${fmt(y + wv())} ${fmt(x + w + wv())} ${fmt(y + cr + wv())}`,
    `Q ${fmt(x + w + wv() * 1.1)} ${fmt(my + wv())} ${fmt(x + w + wv())} ${fmt(y + h - cr + wv())}`,
    `Q ${fmt(x + w + wv())} ${fmt(y + h + wv())} ${fmt(x + w - cr + wv())} ${fmt(y + h + wv())}`,
    `Q ${fmt(mx + wv())} ${fmt(y + h + wv() * 1.1)} ${fmt(x + cr + wv())} ${fmt(y + h + wv())}`,
    `Q ${fmt(x + wv())} ${fmt(y + h + wv())} ${fmt(x + wv())} ${fmt(y + h - cr + wv())}`,
    `Q ${fmt(x + wv() * 1.1)} ${fmt(my + wv())} ${fmt(x + wv())} ${fmt(y + cr + wv())}`,
    `Q ${fmt(x + wv())} ${fmt(y + wv())} ${fmt(x + cr + wv())} ${fmt(y + wv())}`,
    'Z',
  ].join(' ');
}

/**
 * Hand-drawn organic circle/ellipse path.
 */
export function handCirclePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rand: RandFn,
  amp: number,
  segments = 12
): string {
  const pts: Point[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const dr = 1 + wobbleRange(rand, amp / Math.max(rx, ry, 1));
    pts.push({
      x: cx + Math.cos(angle) * rx * dr,
      y: cy + Math.sin(angle) * ry * dr,
    });
  }
  return wobblePolyline(pts, rand, amp * 0.25, true, false);
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return 1;
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
