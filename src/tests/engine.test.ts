import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { renderDoodleQR } from '../engine/doodleRenderer';
import { getContrastRatio } from '../engine/prng';
import { solveQArtQR } from '../engine/qartEncoder';
import { buildQRMatrix } from '../engine/qrMatrix';
import type { DoodleQRConfig } from '../engine/types';

const BASE_CONFIG: DoodleQRConfig = {
  content: 'https://letschips.xyz',
  inkColor: '#193BB2',
  bgColor: '#FFFFFF',
  themePack: 'mix',
  richness: 'balanced',
  wobble: 'natural',
  finderStyle: 'rounded',
  showCenterText: true,
  centerText: 'letschips.xyz',
  seed: 0,
  quietZone: 2.8,
};

function decodeMatrixWithJsQR(modules: boolean[][]): string | null {
  const N = modules.length;
  const scale = 6;
  const pad = 4;
  const W = (N + pad * 2) * scale;
  const rgba = new Uint8ClampedArray(W * W * 4).fill(255);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (modules[r][c]) {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const idx = (((r + pad) * scale + dy) * W + ((c + pad) * scale + dx)) * 4;
            rgba[idx] = 25;
            rgba[idx + 1] = 59;
            rgba[idx + 2] = 178;
          }
        }
      }
    }
  }
  return jsQR(rgba, W, W)?.data ?? null;
}

describe('QArt GF(2) padding-bit encoder', () => {
  const payloads = [
    'https://letschips.xyz',
    'https://github.com/zimai233',
    '今天也要开心呀✨',
    'https://example.com/path?' + 'a=123&'.repeat(18),
  ];

  for (const text of payloads) {
    it(`generates 100% jsQR-decodable QArt matrix for: ${text.slice(0, 28)}`, () => {
      const size = 57;
      const target = Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => (r + c) % 3 === 0)
      );
      const priority = Array.from({ length: size }, () => Array(size).fill(20));
      const solved = solveQArtQR(text, target, priority, [0, 1]);
      expect(solved).not.toBeNull();
      expect(solved!.isQArt).toBe(true);
      expect(solved!.freeBits).toBeGreaterThan(100);
      expect(decodeMatrixWithJsQR(solved!.modules)).toBe(text);
    });
  }
});

describe('QR matrix fallback builder', () => {
  it('handles Chinese UTF-8 content', () => {
    const m = buildQRMatrix('今天也要开心呀✨');
    expect(m.ecLevel).toBe('H');
    expect(m.size).toBeGreaterThanOrEqual(33);
  });
});

describe('Full-canvas QArt Doodle Collage renderer', () => {
  it('produces valid SVG with >= 12 big adorable hero doodles at balanced richness', () => {
    const res = renderDoodleQR(BASE_CONFIG, 0);
    expect(res.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(res.svg).toContain('doodle-collage-layer');
    expect(res.svg).toContain('doodle-confetti-layer');
    expect(res.svg).not.toContain('NaN');
    expect(res.svg).not.toContain('Infinity');
    expect(res.placements.length).toBeGreaterThanOrEqual(12);
  });

  it('is deterministic for the same seed and changes layout for a different seed', () => {
    const a1 = renderDoodleQR({ ...BASE_CONFIG, seed: 3 }, 0);
    const a2 = renderDoodleQR({ ...BASE_CONFIG, seed: 3 }, 0);
    const b = renderDoodleQR({ ...BASE_CONFIG, seed: 4 }, 0);
    expect(a1.svg).toBe(a2.svg);
    expect(a1.svg).not.toBe(b.svg);
  });

  it('supports all theme packs and finder styles without errors', () => {
    for (const themePack of ['mix', 'sweets', 'nature', 'minimal'] as const) {
      for (const finderStyle of ['rounded', 'sketchy', 'heart'] as const) {
        const res = renderDoodleQR({ ...BASE_CONFIG, themePack, finderStyle }, 0);
        expect(res.svg).not.toContain('NaN');
        expect(res.placements.length).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('supports CJK center labels safely', () => {
    const res = renderDoodleQR(
      { ...BASE_CONFIG, content: '今天也要开心呀✨', centerText: '开心每一天' },
      0
    );
    expect(res.svg).toContain('开心每一天');
    expect(res.svg).not.toContain('NaN');
  });
});

describe('Contrast ratio helper', () => {
  it('computes high contrast for cobalt blue on white', () => {
    expect(getContrastRatio('#193BB2', '#FFFFFF')).toBeGreaterThan(8);
  });
});
