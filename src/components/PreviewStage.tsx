import { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, FileCode2, ShieldAlert } from 'lucide-react';
import { svgToPngBlob } from '../engine/scanVerifier';
import type { GeneratedDoodleResult } from '../engine/types';

interface PreviewStageProps {
  result: GeneratedDoodleResult | null;
  busy: boolean;
  expectedContent: string;
}

export function PreviewStage({ result, busy, expectedContent }: PreviewStageProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const flashMsg = (msg: string) => {
    setExportMsg(msg);
    window.setTimeout(() => setExportMsg(null), 2200);
  };

  const handleDownloadPng = async () => {
    if (!result) return;
    try {
      const pngBlob = await svgToPngBlob(result.svg, 2000);
      const url = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `doodle-qr-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      flashMsg('已下载 2000×2000 高清 PNG');
    } catch {
      flashMsg('导出 PNG 失败，请重试');
    }
  };

  const handleDownloadSvg = () => {
    if (!result) return;
    const blob = new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doodle-qr-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    flashMsg('已下载矢量 SVG');
  };

  const handleCopyImage = async () => {
    if (!result) return;
    try {
      const pngBlob = await svgToPngBlob(result.svg, 1200);
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
        setCopied(true);
        flashMsg('已复制图片到剪贴板');
        window.setTimeout(() => setCopied(false), 1800);
      } else {
        await handleDownloadPng();
      }
    } catch {
      flashMsg('当前浏览器不支持直接复制图片，请点击下载 PNG');
    }
  };

  const v = result?.verification;
  const heroNames = result?.placements.map((p) => p.name) ?? [];

  return (
    <section className="preview-column" aria-label="实时预览与导出">
      <div className="preview-card">
        <div className="sketchbook-mat">
          <div className={`qr-frame ${busy ? 'is-busy' : ''}`}>
            {result ? (
              <div
                style={{ width: '100%', height: '100%' }}
                dangerouslySetInnerHTML={{ __html: result.svg }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#7c869f',
                  fontSize: '0.9rem',
                }}
              >
                正在手绘生成中...
              </div>
            )}
          </div>
        </div>

        {/* Live Scan Verification Badge */}
        {v && (
          <div className="verify-strip" aria-live="polite">
            <div className={`verify-pill ${v.verified ? 'is-ok' : 'is-warn'}`}>
              <span className="verify-status-left">
                {v.verified ? (
                  <>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    双模式扫码验证通过（高清 + 模拟手机模糊）
                  </>
                ) : (
                  <>
                    <ShieldAlert size={16} aria-hidden="true" />
                    未通过自动自检，建议加深对比度或精简涂鸦
                  </>
                )}
              </span>
              <span className="verify-meta">
                <span>V{v.version} · {v.gridSize}×{v.gridSize}</span>
                <span>容错 {v.ecLevel}</span>
                <span>{v.heroCount} 个大涂鸦</span>
              </span>
            </div>

            <button
              type="button"
              className="verify-details-toggle"
              aria-expanded={showDetails}
              onClick={() => setShowDetails((prev) => !prev)}
            >
              {showDetails ? '收起自检详情' : '查看扫码自检详情'}
            </button>

            {showDetails && (
              <div className="verify-detail-box">
                <div>
                  <strong>目标内容：</strong>
                  {expectedContent}
                </div>
                <div>
                  <strong>高清实测解码 (520px)：</strong>
                  {v.crispDecoded ?? '未能解码'}
                </div>
                <div>
                  <strong>模拟模糊解码 (320px)：</strong>
                  {v.blurDecoded ?? '未能解码'}
                </div>
                <div>
                  <strong>渲染优化等级：</strong>Level {v.healLevel}（
                  {v.healLevel === 0
                    ? '全量手绘原稿 · 无打点'
                    : v.healLevel === 1
                      ? '微调线条权重 · 无打点'
                      : v.healLevel === 2
                        ? '精简高冲突插画 · 无打点'
                        : v.healLevel === 3
                          ? '保留精选插画 · 无打点'
                          : '纯净涂鸦保底模式'}
                  ）
                </div>
                {heroNames.length > 0 && (
                  <div className="hero-tag-list">
                    {heroNames.map((name, idx) => (
                      <span key={`${name}-${idx}`} className="hero-tag">
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="export-actions">
          <button
            type="button"
            className="action-btn is-primary"
            disabled={!result}
            onClick={() => void handleDownloadPng()}
          >
            <Download size={16} aria-hidden="true" />
            下载高清 PNG
          </button>
          <button
            type="button"
            className="action-btn"
            disabled={!result}
            onClick={handleDownloadSvg}
          >
            <FileCode2 size={16} aria-hidden="true" />
            矢量 SVG
          </button>
          <button
            type="button"
            className="action-btn"
            disabled={!result}
            onClick={() => void handleCopyImage()}
          >
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? '已复制' : '复制图片'}
          </button>
        </div>

        <p className="studio-tip">
          {exportMsg || '💡 小贴士：你也可以直接拿起手机对着屏幕扫一扫；支持随时按 Ctrl+V 粘贴任意二维码重绘！'}
        </p>
      </div>
    </section>
  );
}
