import { useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Link2, QrCode, Upload } from 'lucide-react';
import { decodeQRImageFile } from '../engine/qrDecoder';

interface InputPanelProps {
  content: string;
  onContentChange: (value: string, suggestedLabel?: string) => void;
}

type InputTab = 'text' | 'upload';

const QUICK_EXAMPLES = [
  { label: 'letschips.xyz', content: 'https://letschips.xyz', center: 'letschips.xyz' },
  { label: 'GitHub', content: 'https://github.com/zimai233', center: 'github.com' },
  { label: '表白彩蛋', content: '今天也要开心呀 ✨', center: 'happy day' },
];

export function InputPanel({ content, onContentChange }: InputPanelProps) {
  const [tab, setTab] = useState<InputTab>('text');
  const [dragging, setDragging] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [uploadState, setUploadState] = useState<{
    ok: boolean;
    message: string;
    decoded?: string;
    thumb?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: Blob) => {
    setDecoding(true);
    setUploadState(null);
    const res = await decodeQRImageFile(file);
    setDecoding(false);

    if (res.success && res.content) {
      setUploadState({
        ok: true,
        message: '已自动提取并重绘',
        decoded: res.content,
        thumb: res.previewDataUrl,
      });
      onContentChange(res.content);
    } else {
      setUploadState({
        ok: false,
        message: res.error || '未能识别到二维码',
        thumb: res.previewDataUrl,
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setTab('upload');
      void handleFile(file);
    }
  };

  return (
    <section className="card" aria-label="二维码内容输入">
      <h2 className="card-title">
        <QrCode size={17} aria-hidden="true" />
        1. 输入内容或导入二维码
      </h2>

      <div className="tab-bar" role="tablist" aria-label="输入方式">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'text'}
          className="tab-btn"
          onClick={() => setTab('text')}
        >
          <Link2 size={15} aria-hidden="true" />
          链接 / 文本
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upload'}
          className="tab-btn"
          onClick={() => setTab('upload')}
        >
          <Upload size={15} aria-hidden="true" />
          上传 / 粘贴二维码
        </button>
      </div>

      {tab === 'text' ? (
        <div>
          <label className="field-label" htmlFor="qr-content-input">
            <span>目标链接、文字、微信号或任意内容</span>
            <span>{content.length} 字符</span>
          </label>
          <textarea
            id="qr-content-input"
            className="text-area"
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            placeholder="例如：https://letschips.xyz 或一段可爱的祝福语"
            rows={3}
          />
          <div className="quick-chips" aria-label="快速示例">
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                className="chip-btn"
                onClick={() => onContentChange(ex.content, ex.center)}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <div
            role="button"
            tabIndex={0}
            className={`dropzone ${dragging ? 'is-dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className="dropzone-icon">
              <Upload size={18} aria-hidden="true" />
            </div>
            <span className="dropzone-main">
              {decoding ? '正在本地识别二维码...' : '点击上传、拖拽或直接 Ctrl+V 粘贴'}
            </span>
            <span className="dropzone-sub">支持普通二维码、截图、透明底 PNG（不会上传到任何服务器）</span>
          </div>

          {uploadState && (
            <div className={`upload-result ${uploadState.ok ? 'is-ok' : 'is-err'}`} role="status">
              {uploadState.thumb && (
                <img src={uploadState.thumb} alt="上传的二维码缩略图" className="upload-thumb" />
              )}
              <div className="upload-result-text">
                <strong>
                  {uploadState.ok ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {uploadState.message}
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <AlertCircle size={14} aria-hidden="true" />
                      识别失败
                    </span>
                  )}
                </strong>
                <span className="upload-decoded-preview">
                  {uploadState.ok ? uploadState.decoded : uploadState.message}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
