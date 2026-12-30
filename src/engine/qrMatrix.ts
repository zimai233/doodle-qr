import QRCode from 'qrcode';
import type { QRMatrixData } from './types';

// Standard QR Code Alignment Pattern center coordinates for versions 1..40
const ALIGNMENT_COORDS: number[][] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

function getAlignmentCenters(version: number): Array<[number, number]> {
  if (version < 2 || version > 40) return [];
  const coords = ALIGNMENT_COORDS[version] || [];
  const centers: Array<[number, number]> = [];
  const lastIdx = coords.length - 1;
  for (let i = 0; i <= lastIdx; i++) {
    for (let j = 0; j <= lastIdx; j++) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === lastIdx) ||
        (i === lastIdx && j === 0)
      ) {
        continue;
      }
      centers.push([coords[i], coords[j]]);
    }
  }
  return centers;
}

export function isFinderCell(r: number, c: number, size: number): boolean {
  if (r <= 6 && c <= 6) return true;
  if (r <= 6 && c >= size - 7) return true;
  if (r >= size - 7 && c <= 6) return true;
  return false;
}

export function buildQRMatrix(
  content: string,
  maskPattern?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
): QRMatrixData {
  const safeContent = content.length > 0 ? content : 'https://letschips.xyz';
  const levels: Array<'H' | 'Q' | 'M'> = ['H', 'Q', 'M'];

  let qr: ReturnType<typeof QRCode.create> | null = null;
  let chosenLevel: 'H' | 'Q' | 'M' = 'H';

  for (const level of levels) {
    try {
      const autoQr = QRCode.create(safeContent, {
        errorCorrectionLevel: level,
        maskPattern,
      });
      if (level === 'H' && autoQr.version < 4) {
        // Force Version 4 (33x33) for short URLs: 64 EC codewords (+45% over V3) for dot-free cute art
        qr = QRCode.create(safeContent, {
          errorCorrectionLevel: level,
          version: 4,
          maskPattern,
        });
      } else {
        qr = autoQr;
      }
      chosenLevel = level;
      break;
    } catch {
      // Exceeds capacity for this EC level, try next lower level
    }
  }

  if (!qr) {
    qr = QRCode.create(safeContent.slice(0, 1800), { errorCorrectionLevel: 'M' });
    chosenLevel = 'M';
  }

  const size = qr.modules.size;
  const version = qr.version;
  const data = qr.modules.data;

  const modules: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => Boolean(data[r * size + c]))
  );

  const functional: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  // Top-left finder + separator + format info
  for (let r = 0; r <= Math.min(8, size - 1); r++) {
    for (let c = 0; c <= Math.min(8, size - 1); c++) {
      functional[r][c] = true;
    }
  }
  // Top-right finder + separator + format info
  for (let r = 0; r <= Math.min(8, size - 1); r++) {
    for (let c = Math.max(0, size - 8); c < size; c++) {
      functional[r][c] = true;
    }
  }
  // Bottom-left finder + separator + format info
  for (let r = Math.max(0, size - 8); r < size; r++) {
    for (let c = 0; c <= Math.min(8, size - 1); c++) {
      functional[r][c] = true;
    }
  }

  // Timing patterns
  for (let i = 0; i < size; i++) {
    functional[6][i] = true;
    functional[i][6] = true;
  }

  // Alignment patterns
  const alignmentCenters = getAlignmentCenters(version);
  for (const [ar, ac] of alignmentCenters) {
    for (let r = ar - 2; r <= ar + 2; r++) {
      for (let c = ac - 2; c <= ac + 2; c++) {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          functional[r][c] = true;
        }
      }
    }
  }

  // Dark module
  const darkR = 4 * version + 9;
  if (darkR >= 0 && darkR < size) {
    functional[darkR][8] = true;
  }

  // Version info areas (versions >= 7)
  if (version >= 7) {
    for (let r = 0; r <= 5; r++) {
      for (let c = size - 11; c <= size - 9; c++) {
        functional[r][c] = true;
      }
    }
    for (let r = size - 11; r <= size - 9; r++) {
      for (let c = 0; c <= 5; c++) {
        functional[r][c] = true;
      }
    }
  }

  return {
    size,
    version,
    ecLevel: chosenLevel,
    modules,
    functional,
    alignmentCenters,
  };
}
