import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { InputPanel } from './components/InputPanel';
import { PreviewStage } from './components/PreviewStage';
import { StylePanel } from './components/StylePanel';
import { getContrastRatio } from './engine/prng';
import { decodeQRImageFile } from './engine/qrDecoder';
import { generateVerifiedDoodleQR } from './engine/scanVerifier';
import {
  extractDisplayLabel,
  type DoodleQRConfig,
  type GeneratedDoodleResult,
} from './engine/types';

const INITIAL_CONFIG: DoodleQRConfig = {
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

export default function App() {
  const [config, setConfig] = useState<DoodleQRConfig>(INITIAL_CONFIG);
  const [result, setResult] = useState<GeneratedDoodleResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const contrastRatio = useMemo(
    () => getContrastRatio(config.inkColor, config.bgColor),
    [config.inkColor, config.bgColor]
  );

  // Sync brand accent CSS variable with selected ink color
  useEffect(() => {
    document.documentElement.style.setProperty('--ink', config.inkColor);
  }, [config.inkColor]);

  const updateContent = useCallback((value: string, suggestedLabel?: string) => {
    setConfig((prev) => {
      const nextLabel = suggestedLabel !== undefined ? suggestedLabel : extractDisplayLabel(value);
      return {
        ...prev,
        content: value,
        centerText: nextLabel || prev.centerText,
      };
    });
  }, []);

  const updateStyle = useCallback((patch: Partial<DoodleQRConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const shuffleSeed = useCallback(() => {
    setConfig((prev) => ({ ...prev, seed: (prev.seed + 1) % 999 }));
  }, []);

  // Generate & dual-verify doodle QR with short debounce
  useEffect(() => {
    const id = ++reqIdRef.current;
    setBusy(true);
    const timer = window.setTimeout(() => {
      void generateVerifiedDoodleQR(config).then((res) => {
        if (id === reqIdRef.current) {
          setResult(res);
          setBusy(false);
        }
      });
    }, 100);

    return () => window.clearTimeout(timer);
  }, [config]);

  // Global clipboard paste support for existing QR images
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void decodeQRImageFile(file).then((decoded) => {
              if (decoded.success && decoded.content) {
                updateContent(decoded.content);
                setPasteNotice(`已从剪贴板二维码提取内容并重绘：${decoded.content}`);
                window.setTimeout(() => setPasteNotice(null), 3600);
              }
            });
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [updateContent]);

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 64 64" fill="none">
              <rect x="6" y="6" width="22" height="22" rx="6" stroke={config.inkColor} strokeWidth="6" />
              <rect x="13" y="13" width="8" height="8" rx="2" fill={config.inkColor} />
              <rect x="36" y="6" width="22" height="22" rx="6" stroke={config.inkColor} strokeWidth="6" />
              <rect x="43" y="13" width="8" height="8" rx="2" fill={config.inkColor} />
              <rect x="6" y="36" width="22" height="22" rx="6" stroke={config.inkColor} strokeWidth="6" />
              <rect x="13" y="43" width="8" height="8" rx="2" fill={config.inkColor} />
              <path
                d="M47 54c-7-4.8-11-9.2-11-13a5.5 5.5 0 0 1 11-2 5.5 5.5 0 0 1 11 2c0 3.8-4 8.2-11 13Z"
                fill={config.inkColor}
              />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">
              DoodleQR
              <span className="brand-badge">可爱涂鸦二维码</span>
            </h1>
            <p className="brand-sub">输入链接或上传旧二维码 · 纯本地手绘算法 · 实时双测保证可扫</p>
          </div>
        </div>

        <div className="header-pill">
          <ShieldCheck size={14} aria-hidden="true" />
          100% 浏览器本地生成 · 零上传 · 免费
        </div>
      </header>

      {pasteNotice && (
        <div
          role="status"
          style={{
            marginBottom: 14,
            padding: '8px 14px',
            borderRadius: 12,
            background: '#eaf9f0',
            border: '1px solid #bfe9cf',
            color: '#146c3e',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          {pasteNotice}
        </div>
      )}

      <main className="studio-grid">
        <div className="controls-column">
          <InputPanel content={config.content} onContentChange={updateContent} />
          <StylePanel
            config={config}
            contrastRatio={contrastRatio}
            onChange={updateStyle}
            onShuffle={shuffleSeed}
          />
        </div>

        <PreviewStage
          result={result}
          busy={busy}
          expectedContent={config.content.trim() || 'https://letschips.xyz'}
        />
      </main>

      <footer className="studio-footer">
        DoodleQR · 专为可爱手账风二维码打造，内置高容错编码与双模式扫码自检
      </footer>
    </div>
  );
}
