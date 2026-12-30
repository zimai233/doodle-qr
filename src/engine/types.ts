export type ThemePackId = 'mix' | 'sweets' | 'nature' | 'minimal';
export type FinderStyle = 'rounded' | 'sketchy' | 'heart';
export type RichnessLevel = 'light' | 'balanced' | 'rich';
export type WobbleLevel = 'neat' | 'natural' | 'playful';

export interface DoodlePalette {
  id: string;
  name: string;
  ink: string;
  bg: string;
  accent: string;
}

export const DOODLE_PALETTES: DoodlePalette[] = [
  { id: 'cobalt', name: '经典克莱因蓝', ink: '#193BB2', bg: '#FFFFFF', accent: '#E8EEFF' },
  { id: 'strawberry', name: '草莓甜心粉', ink: '#B01752', bg: '#FFF9FB', accent: '#FFE6EF' },
  { id: 'matcha', name: '抹茶森林绿', ink: '#1D6F4E', bg: '#F7FBF8', accent: '#E2F3E9' },
  { id: 'caramel', name: '焦糖可可棕', ink: '#6D3F26', bg: '#FFFDF7', accent: '#F5EAD9' },
  { id: 'taro', name: '芋泥葡萄紫', ink: '#5B2CA0', bg: '#FAF8FF', accent: '#EFE8FF' },
  { id: 'ink', name: '手账墨水黑', ink: '#1A1A22', bg: '#FFFFFF', accent: '#EFEFF4' },
];

export interface DoodleQRConfig {
  content: string;
  inkColor: string;
  bgColor: string;
  themePack: ThemePackId;
  richness: RichnessLevel;
  wobble: WobbleLevel;
  finderStyle: FinderStyle;
  showCenterText: boolean;
  centerText: string;
  seed: number;
  quietZone: number;
}

export interface QRMatrixData {
  size: number;
  version: number;
  ecLevel: 'L' | 'M' | 'Q' | 'H';
  modules: boolean[][];
  functional: boolean[][];
  alignmentCenters: Array<[number, number]>;
  isQArt?: boolean;
  freeBits?: number;
  maskPattern?: number;
}

export interface HeroPlacement {
  id: string;
  name: string;
  r0: number;
  c0: number;
  w: number;
  h: number;
  conflicts: number;
}

export interface BannerBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  rowStart: number;
  rowEnd: number;
  colStart: number;
  colEnd: number;
}

export interface RenderResult {
  svg: string;
  matrix: QRMatrixData;
  placements: HeroPlacement[];
  banner: BannerBounds | null;
  healLevel: number;
}

export interface VerificationResult {
  verified: boolean;
  crispDecoded: string | null;
  blurDecoded: string | null;
  version: number;
  gridSize: number;
  ecLevel: string;
  healLevel: number;
  heroCount: number;
  contrastRatio: number;
}

export interface GeneratedDoodleResult {
  svg: string;
  matrix: QRMatrixData;
  placements: HeroPlacement[];
  verification: VerificationResult;
}

export function getWobbleAmp(wobble: WobbleLevel): number {
  switch (wobble) {
    case 'neat':
      return 0.028;
    case 'natural':
      return 0.068;
    case 'playful':
      return 0.115;
  }
}

export function extractDisplayLabel(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (/\./.test(trimmed) && !/\s/.test(trimmed)) {
      const url = new URL(withProto);
      const host = url.hostname.replace(/^www\./i, '');
      if (host.length <= 20) return host;
    }
  } catch {
    // ignore URL parse error
  }
  return trimmed.length <= 16 ? trimmed : '';
}
