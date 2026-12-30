import jsQR from 'jsqr';

export interface QRDecodeOutcome {
  success: boolean;
  content?: string;
  previewDataUrl?: string;
  error?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法加载图片'));
    img.src = src;
  });
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function tryJsQR(img: HTMLImageElement, targetMax: number, highContrast: boolean): string | null {
  const scale = Math.min(1, targetMax / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Fill white behind transparent PNGs
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  if (highContrast) {
    const data = imageData.data;
    // Compute average luminance for adaptive binarization
    let sum = 0;
    const totalPx = w * h;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    const threshold = Math.max(85, Math.min(185, sum / totalPx));
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const v = lum < threshold ? 0 : 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }

  const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
  return decoded?.data ?? null;
}

/**
 * Multi-pass client-side QR decoder supporting photos, colored QRs, inverted QRs, and transparent PNGs.
 */
export async function decodeQRImageFile(file: Blob): Promise<QRDecodeOutcome> {
  try {
    const dataUrl = await readAsDataUrl(file);
    const img = await loadImage(dataUrl);

    const passes: Array<[number, boolean]> = [
      [1200, false],
      [640, false],
      [380, false],
      [900, true],
      [520, true],
    ];

    for (const [maxSize, contrast] of passes) {
      const result = tryJsQR(img, maxSize, contrast);
      if (result) {
        return {
          success: true,
          content: result,
          previewDataUrl: dataUrl,
        };
      }
    }

    return {
      success: false,
      previewDataUrl: dataUrl,
      error: '未检测到清晰的二维码，请尝试裁切四周留白或上传更清晰的截图。',
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : '图片解析失败',
    };
  }
}
