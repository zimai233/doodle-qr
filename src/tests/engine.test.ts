import { describe, expect, it } from 'vitest';
import { renderDoodleQR } from '../engine/doodleRenderer';
import { getContrastRatio } from '../engine/prng';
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

describe('QR matrix builder', () => {
  it('forces at least Version 4 (33x33) with EC level H for short URLs', () => {
    const m = buildQRMatrix('https://letschips.xyz');
    expect(m.ecLevel).toBe('H');
    expect(m.version).toBeGreaterThanOrEqual(4);
    expect(m.size).toBe(33);
    expect(m.alignmentCenters.length).toBeGreaterThanOrEqual(1);
  });

  it('handles long URLs gracefully', () => {
    const longUrl = 'https://example.com/path?' + 'a=12345&'.repeat(20);
    const m = buildQRMatrix(longUrl);
    expect(m.size).toBeGreaterThan(33);
    expect(['H', 'Q', 'M']).toContain(m.ecLevel);
  });

  it('handles Chinese UTF-8 content', () => {
    const m = buildQRMatrix('今天也要开心呀✨');
    expect(m.ecLevel).toBe('H');
    expect(m.size).toBeGreaterThanOrEqual(33);
  });
});

describe('Doodle QR renderer', () => {
  it('produces valid dot-free SVG with explicit dimensions and no NaN values', () => {
    const res = renderDoodleQR(BASE_CONFIG, 0);
    expect(res.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(res.svg).toContain('width="1000"');
    expect(res.svg).toContain('height="1000"');
    expect(res.svg).not.toContain('doodle-heal-anchors');
    expect(res.svg).not.toContain('NaN');
    expect(res.svg).not.toContain('Infinity');
    expect(res.svg).toContain('</svg>');
  });

  it('never overlaps hero doodles with functional QR cells', () => {
    for (const seed of [0, 1, 2, 7, 15]) {
      const res = renderDoodleQR({ ...BASE_CONFIG, seed, richness: 'rich' }, 0);
      for (const p of res.placements) {
        for (let r = p.r0; r < p.r0 + p.h; r++) {
          for (let c = p.c0; c < p.c0 + p.w; c++) {
            expect(res.matrix.functional[r][c]).toBe(false);
          }
        }
      }
    }
  });

  it('is deterministic for the same seed and changes for a different seed', () => {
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
        expect(res.svg).toContain('<svg');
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

  it('flags low contrast for light yellow on white', () => {
    expect(getContrastRatio('#F5E663', '#FFFFFF')).toBeLessThan(2);
  });
});
