import type { QRMatrixData } from './types';

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

const GEN_POLY_CACHE = new Map<number, Uint8Array>();

function rsGeneratorPoly(ecLen: number): Uint8Array {
  const cached = GEN_POLY_CACHE.get(ecLen);
  if (cached) return cached;
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecLen; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  GEN_POLY_CACHE.set(ecLen, poly);
  return poly;
}

export function rsEncodeBlock(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

interface QArtVersionSpec {
  version: number;
  size: number;
  totalCW: number;
  dataCW: number;
  ecPerBlock: number;
  blocks: number;
  align: number[];
}

// Exact ISO/IEC 18004 Level L specs for versions 4..10
const QART_SPECS_L: QArtVersionSpec[] = [
  { version: 4, size: 33, totalCW: 100, dataCW: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { version: 5, size: 37, totalCW: 134, dataCW: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { version: 6, size: 41, totalCW: 172, dataCW: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
  { version: 7, size: 45, totalCW: 196, dataCW: 156, ecPerBlock: 20, blocks: 2, align: [6, 22, 38] },
  { version: 8, size: 49, totalCW: 242, dataCW: 194, ecPerBlock: 24, blocks: 2, align: [6, 24, 42] },
  { version: 9, size: 53, totalCW: 292, dataCW: 232, ecPerBlock: 30, blocks: 2, align: [6, 26, 46] },
  { version: 10, size: 57, totalCW: 346, dataCW: 274, ecPerBlock: 18, blocks: 4, align: [6, 28, 50] },
];

function getBlockLengths(spec: QArtVersionSpec): number[] {
  const base = Math.floor(spec.dataCW / spec.blocks);
  const extra = spec.dataCW % spec.blocks;
  const result: number[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    // Shorter blocks come first in ISO/IEC 18004
    result.push(b < spec.blocks - extra ? base : base + 1);
  }
  return result;
}

function getAlignmentCenters(spec: QArtVersionSpec): Array<[number, number]> {
  const coords = spec.align;
  const last = coords.length - 1;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= last; i++) {
    for (let j = 0; j <= last; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      out.push([coords[i], coords[j]]);
    }
  }
  return out;
}

function bchRemainder(val: number, poly: number, polyBits: number): number {
  let d = val;
  while (bitLength(d) >= polyBits) {
    d ^= poly << (bitLength(d) - polyBits);
  }
  return d;
}

function bitLength(n: number): number {
  let l = 0;
  let v = n >>> 0;
  while (v > 0) {
    v >>>= 1;
    l++;
  }
  return l;
}

/** ISO/IEC 18004 Format Info for Level L (indicator = 0b01) */
function getFormatBitsLevelL(mask: number): number {
  const data = (0b01 << 3) | (mask & 0b111);
  const rem = bchRemainder(data << 10, 0b10100110111, 11);
  return ((data << 10) | rem) ^ 0b101010000010010;
}

/** ISO/IEC 18004 Version Info for V >= 7 */
function getVersionBits(version: number): number {
  const rem = bchRemainder(version << 12, 0b1111100100101, 13);
  return (version << 12) | rem;
}

function maskBit(mask: number, r: number, c: number): number {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0 ? 1 : 0;
    case 1:
      return r % 2 === 0 ? 1 : 0;
    case 2:
      return c % 3 === 0 ? 1 : 0;
    case 3:
      return (r + c) % 3 === 0 ? 1 : 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0 ? 1 : 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0 ? 1 : 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0 ? 1 : 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0 ? 1 : 0;
    default:
      return 0;
  }
}

export function selectQArtSpec(content: string): QArtVersionSpec | null {
  const bytes = new TextEncoder().encode(content);
  const len = bytes.length;
  // Choose version with generous free padding bytes (ideally >= 45% free bits for full-canvas art!)
  for (const spec of QART_SPECS_L) {
    const headerBits = spec.version <= 9 ? 12 : 20;
    const fixedBytes = Math.ceil((headerBits + len * 8 + 4) / 8);
    if (fixedBytes <= spec.dataCW - Math.max(24, Math.floor(spec.dataCW * 0.4))) {
      return spec;
    }
  }
  // Still allow V10 if payload fits with >= 18 free bytes
  const v10 = QART_SPECS_L[QART_SPECS_L.length - 1];
  const fixedV10 = Math.ceil((20 + len * 8 + 4) / 8);
  if (fixedV10 <= v10.dataCW - 18) return v10;
  return null;
}

interface PlacedBit {
  r: number;
  c: number;
  cwIdx: number;
  bitInByte: number; // 7 (MSB) .. 0 (LSB)
}

interface TemplateData {
  size: number;
  modules: number[][]; // -1 unset data, 0 light fixed, 1 dark fixed
  functional: boolean[][];
  alignmentCenters: Array<[number, number]>;
  zigzag: PlacedBit[];
  blockLengths: number[];
  dataCWToBlock: Array<{ b: number; localCW: number }>;
  ecCWToBlock: Array<{ b: number; localCW: number }>;
}

const TEMPLATE_CACHE = new Map<number, TemplateData>();

function buildTemplate(spec: QArtVersionSpec): TemplateData {
  const cached = TEMPLATE_CACHE.get(spec.version);
  if (cached) return cached;

  const size = spec.size;
  const modules: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const functional: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r][c] = dark ? 1 : 0;
    functional[r][c] = true;
  };

  // Finder patterns + separators
  const finderOrigins: Array<[number, number]> = [
    [0, 0],
    [0, size - 7],
    [size - 7, 0],
  ];
  for (const [fr, fc] of finderOrigins) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
          (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        setFunc(fr + dr, fc + dc, dark);
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(i, 6, i % 2 === 0);
    setFunc(6, i, i % 2 === 0);
  }

  // Alignment patterns
  const alignmentCenters = getAlignmentCenters(spec);
  for (const [ar, ac] of alignmentCenters) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = dr === -2 || dr === 2 || dc === -2 || dc === 2 || (dr === 0 && dc === 0);
        setFunc(ar + dr, ac + dc, dark);
      }
    }
  }

  // Reserve format info slots
  for (let i = 0; i < 15; i++) {
    if (i < 6) setFunc(i, 8, false);
    else if (i < 8) setFunc(i + 1, 8, false);
    else setFunc(size - 15 + i, 8, false);

    if (i < 8) setFunc(8, size - i - 1, false);
    else if (i < 9) setFunc(8, 15 - i, false);
    else setFunc(8, 15 - i - 1, false);
  }
  // Dark module
  setFunc(size - 8, 8, true);

  // Version info (V >= 7)
  if (spec.version >= 7) {
    const vBits = getVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setFunc(a, size - 11 + b, dark);
      setFunc(size - 11 + b, a, dark);
    }
  }

  // Zigzag data placement order
  const zigzag: PlacedBit[] = [];
  let dir = -1;
  let cwIdx = 0;
  let bitInByte = 7;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let row = dir === -1 ? size - 1 : 0; dir === -1 ? row >= 0 : row < size; row += dir) {
      for (let k = 0; k < 2; k++) {
        const c = col - k;
        if (!functional[row][c]) {
          zigzag.push({ r: row, c, cwIdx, bitInByte });
          bitInByte--;
          if (bitInByte < 0) {
            bitInByte = 7;
            cwIdx++;
          }
        }
      }
    }
    dir = -dir;
  }

  // Build interleaving maps matching ISO/IEC 18004
  const blockLengths = getBlockLengths(spec);
  const maxDataLen = Math.max(...blockLengths);
  const dataCWToBlock: Array<{ b: number; localCW: number }> = [];
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      if (i < blockLengths[b]) {
        dataCWToBlock.push({ b, localCW: i });
      }
    }
  }
  const ecCWToBlock: Array<{ b: number; localCW: number }> = [];
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      ecCWToBlock.push({ b, localCW: i });
    }
  }

  const tpl: TemplateData = {
    size,
    modules,
    functional,
    alignmentCenters,
    zigzag,
    blockLengths,
    dataCWToBlock,
    ecCWToBlock,
  };
  TEMPLATE_CACHE.set(spec.version, tpl);
  return tpl;
}

function getBit(vec: Uint32Array, idx: number): number {
  return (vec[idx >>> 5] >>> (idx & 31)) & 1;
}

function setBit(vec: Uint32Array, idx: number, val: number): void {
  const w = idx >>> 5;
  const m = 1 << (idx & 31);
  if (val) vec[w] |= m;
  else vec[w] &= ~m;
}

function xorInto(dst: Uint32Array, src: Uint32Array): void {
  for (let i = 0; i < dst.length; i++) dst[i] ^= src[i];
}

function packCodewordBits(data: Uint8Array, ec: Uint8Array, words: number): Uint32Array {
  const vec = new Uint32Array(words);
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    for (let b = 0; b < 8; b++) {
      if ((byte >>> (7 - b)) & 1) setBit(vec, i * 8 + b, 1);
    }
  }
  const base = data.length * 8;
  for (let i = 0; i < ec.length; i++) {
    const byte = ec[i];
    for (let b = 0; b < 8; b++) {
      if ((byte >>> (7 - b)) & 1) setBit(vec, base + i * 8 + b, 1);
    }
  }
  return vec;
}

function encodeByteModeHeader(content: string, spec: QArtVersionSpec): {
  fixedBytes: Uint8Array;
  fixedByteCount: number;
} {
  const payload = new TextEncoder().encode(content);
  const countBits = spec.version <= 9 ? 8 : 16;
  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  push(0b0100, 4); // Byte mode
  push(payload.length, countBits);
  for (const byte of payload) push(byte, 8);
  push(0, 4); // Terminator
  while (bits.length % 8 !== 0) bits.push(0);
  const fixedByteCount = bits.length / 8;
  const fixedBytes = new Uint8Array(spec.dataCW);
  for (let i = 0; i < fixedByteCount; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    fixedBytes[i] = v;
  }
  return { fixedBytes, fixedByteCount };
}

/**
 * Solves a 100%-valid ISO/IEC 18004 QR code whose padding & RS parity bits are
 * linearly optimized over GF(2) to match `target[r][c]` in descending `priority[r][c]` order!
 * Zero Reed-Solomon errors are introduced — every scanner decodes cleanly as a normal QR.
 */
export function solveQArtQR(
  content: string,
  target: boolean[][],
  priority: number[][],
  preferredMasks: number[] = [0, 1, 2, 3, 4, 5, 6, 7]
): QRMatrixData | null {
  const safeContent = content.length > 0 ? content : 'https://letschips.xyz';
  const spec = selectQArtSpec(safeContent);
  if (!spec) return null;

  const tpl = buildTemplate(spec);
  const { fixedBytes, fixedByteCount } = encodeByteModeHeader(safeContent, spec);

  // Split fixed data bytes into blocks and identify which local bit indices are free!
  const blockDataOffset: number[] = [];
  let off = 0;
  for (let b = 0; b < spec.blocks; b++) {
    blockDataOffset.push(off);
    off += tpl.blockLengths[b];
  }

  // Precompute cell coordinates for each (blockIdx, localBitIdx)
  const blockCellMap: Array<Array<{ r: number; c: number; priority: number }>> = Array.from(
    { length: spec.blocks },
    (_, b) =>
      Array.from({ length: (tpl.blockLengths[b] + spec.ecPerBlock) * 8 }, () => ({
        r: 0,
        c: 0,
        priority: -1,
      }))
  );

  for (const pb of tpl.zigzag) {
    if (pb.cwIdx >= spec.totalCW) continue;
    const bitInCW = 7 - pb.bitInByte;
    if (pb.cwIdx < spec.dataCW) {
      const { b, localCW } = tpl.dataCWToBlock[pb.cwIdx];
      const bitIdx = localCW * 8 + bitInCW;
      blockCellMap[b][bitIdx] = {
        r: pb.r,
        c: pb.c,
        priority: priority[pb.r]?.[pb.c] ?? 0,
      };
    } else {
      const { b, localCW } = tpl.ecCWToBlock[pb.cwIdx - spec.dataCW];
      const bitIdx = (tpl.blockLengths[b] + localCW) * 8 + bitInCW;
      blockCellMap[b][bitIdx] = {
        r: pb.r,
        c: pb.c,
        priority: priority[pb.r]?.[pb.c] ?? 0,
      };
    }
  }

  // Precompute GF(2) RS basis vectors per block (independent of mask!)
  const blockBases: Array<{
    totalBits: number;
    words: number;
    baseVec: Uint32Array;
    basis: Uint32Array[];
    freeCount: number;
    sortedOrder: number[];
  }> = [];

  let totalFreeBits = 0;
  for (let b = 0; b < spec.blocks; b++) {
    const k = tpl.blockLengths[b];
    const e = spec.ecPerBlock;
    const totalBits = (k + e) * 8;
    const words = Math.ceil(totalBits / 32);

    const baseData = fixedBytes.slice(blockDataOffset[b], blockDataOffset[b] + k);
    const baseEC = rsEncodeBlock(baseData, e);
    const baseVec = packCodewordBits(baseData, baseEC, words);

    const basis: Uint32Array[] = [];
    const startByte = blockDataOffset[b];
    for (let localByte = 0; localByte < k; localByte++) {
      if (startByte + localByte < fixedByteCount) continue;
      for (let bit = 0; bit < 8; bit++) {
        const d = new Uint8Array(k);
        d[localByte] = 1 << (7 - bit);
        const ec = rsEncodeBlock(d, e);
        basis.push(packCodewordBits(d, ec, words));
      }
    }
    totalFreeBits += basis.length;

    const sortedOrder = Array.from({ length: totalBits }, (_, i) => i).sort(
      (a, bIdx) => blockCellMap[b][bIdx].priority - blockCellMap[b][a].priority
    );

    blockBases.push({
      totalBits,
      words,
      baseVec,
      basis,
      freeCount: basis.length,
      sortedOrder,
    });
  }

  let bestScore = Infinity;
  let bestModules: boolean[][] | null = null;
  let bestMask = 0;

  for (const mask of preferredMasks) {
    // Solve each RS block independently via incremental GF(2) Gauss-Jordan elimination
    const solvedBlockBytes: Uint8Array[] = [];
    for (let b = 0; b < spec.blocks; b++) {
      const info = blockBases[b];
      const cur = new Uint32Array(info.baseVec);
      // Clone basis rows for this mask pass
      const rows = info.basis.map((r) => new Uint32Array(r));
      const alive = new Uint8Array(rows.length).fill(1);
      const cellMap = blockCellMap[b];

      for (const p of info.sortedOrder) {
        const cell = cellMap[p];
        if (cell.priority < 0) continue;
        const wantDark = target[cell.r]?.[cell.c] ? 1 : 0;
        const wantRaw = wantDark ^ maskBit(mask, cell.r, cell.c);
        const curBit = getBit(cur, p);

        // Find an alive basis row having bit p = 1
        let pivotIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          if (alive[i] && getBit(rows[i], p)) {
            pivotIdx = i;
            break;
          }
        }
        if (pivotIdx === -1) continue;

        const pivotRow = rows[pivotIdx];
        if (curBit !== wantRaw) {
          xorInto(cur, pivotRow);
        }
        // Eliminate bit p from all other alive rows so locked bits stay fixed
        for (let i = 0; i < rows.length; i++) {
          if (alive[i] && i !== pivotIdx && getBit(rows[i], p)) {
            xorInto(rows[i], pivotRow);
          }
        }
        alive[pivotIdx] = 0;
      }

      // Unpack solved codeword bits back into bytes
      const byteLen = tpl.blockLengths[b] + spec.ecPerBlock;
      const bytes = new Uint8Array(byteLen);
      for (let i = 0; i < byteLen; i++) {
        let v = 0;
        for (let bit = 0; bit < 8; bit++) {
          v = (v << 1) | getBit(cur, i * 8 + bit);
        }
        bytes[i] = v;
      }
      solvedBlockBytes.push(bytes);
    }

    // Interleave data & EC codewords back into standard QR stream
    const stream = new Uint8Array(spec.totalCW);
    let ptr = 0;
    const maxDataLen = Math.max(...tpl.blockLengths);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < spec.blocks; b++) {
        if (i < tpl.blockLengths[b]) stream[ptr++] = solvedBlockBytes[b][i];
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) {
        stream[ptr++] = solvedBlockBytes[b][tpl.blockLengths[b] + i];
      }
    }

    // Assemble final masked matrix & compute weighted mismatch score
    const size = spec.size;
    const mat: boolean[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => tpl.modules[r][c] === 1)
    );

    // Apply format info for (Level L, mask)
    const fmtBits = getFormatBitsLevelL(mask);
    for (let i = 0; i < 15; i++) {
      const dark = ((fmtBits >> i) & 1) === 1;
      if (i < 6) mat[i][8] = dark;
      else if (i < 8) mat[i + 1][8] = dark;
      else mat[size - 15 + i][8] = dark;

      if (i < 8) mat[8][size - i - 1] = dark;
      else if (i < 9) mat[8][15 - i] = dark;
      else mat[8][15 - i - 1] = dark;
    }

    let score = 0;
    for (const pb of tpl.zigzag) {
      const rawBit = pb.cwIdx < stream.length ? (stream[pb.cwIdx] >>> pb.bitInByte) & 1 : 0;
      const dark = (rawBit ^ maskBit(mask, pb.r, pb.c)) === 1;
      mat[pb.r][pb.c] = dark;
      const want = Boolean(target[pb.r]?.[pb.c]);
      if (dark !== want) {
        score += Math.max(1, priority[pb.r]?.[pb.c] ?? 1);
      }
    }

    if (score < bestScore) {
      bestScore = score;
      bestModules = mat;
      bestMask = mask;
    }
  }

  if (!bestModules) return null;

  return {
    size: spec.size,
    version: spec.version,
    ecLevel: 'L',
    modules: bestModules,
    functional: tpl.functional.map((row) => [...row]),
    alignmentCenters: tpl.alignmentCenters,
    isQArt: true,
    freeBits: totalFreeBits,
    maskPattern: bestMask,
  };
}
