import { Palette, Shuffle, Sparkles } from 'lucide-react';
import {
  DOODLE_PALETTES,
  type DoodleQRConfig,
  type FinderStyle,
  type RichnessLevel,
  type ThemePackId,
  type WobbleLevel,
} from '../engine/types';

interface StylePanelProps {
  config: DoodleQRConfig;
  contrastRatio: number;
  onChange: (patch: Partial<DoodleQRConfig>) => void;
  onShuffle: () => void;
}

const THEME_OPTIONS: Array<{ id: ThemePackId; label: string }> = [
  { id: 'mix', label: '全家桶混搭' },
  { id: 'sweets', label: '甜品下午茶' },
  { id: 'nature', label: '萌宠自然' },
  { id: 'minimal', label: '极简手绘' },
];

const RICHNESS_OPTIONS: Array<{ id: RichnessLevel; label: string }> = [
  { id: 'light', label: '简约' },
  { id: 'balanced', label: '均衡' },
  { id: 'rich', label: '超丰富' },
];

const FINDER_OPTIONS: Array<{ id: FinderStyle; label: string }> = [
  { id: 'rounded', label: '手绘圆角' },
  { id: 'sketchy', label: '随性方框' },
  { id: 'heart', label: '可爱爱心' },
];

const WOBBLE_STOPS: WobbleLevel[] = ['neat', 'natural', 'playful'];
const WOBBLE_LABELS: Record<WobbleLevel, string> = {
  neat: '工整',
  natural: '自然手绘',
  playful: '俏皮潦草',
};

export function StylePanel({ config, contrastRatio, onChange, onShuffle }: StylePanelProps) {
  const wobbleIndex = Math.max(0, WOBBLE_STOPS.indexOf(config.wobble));

  return (
    <section className="card" aria-label="涂鸦风格定制">
      <h2 className="card-title">
        <Palette size={17} aria-hidden="true" />
        2. 定制可爱手绘风格
      </h2>

      {/* Palette */}
      <div className="section-block">
        <div className="field-label">
          <span>墨水与纸张配色</span>
          <span>对比度 {contrastRatio.toFixed(1)}:1</span>
        </div>
        <div className="palette-row">
          {DOODLE_PALETTES.map((p) => {
            const active =
              p.ink.toLowerCase() === config.inkColor.toLowerCase() &&
              p.bg.toLowerCase() === config.bgColor.toLowerCase();
            return (
              <button
                key={p.id}
                type="button"
                title={p.name}
                aria-label={p.name}
                aria-pressed={active}
                className={`swatch-btn ${active ? 'is-active' : ''}`}
                onClick={() => onChange({ inkColor: p.ink, bgColor: p.bg })}
              >
                <span className="swatch-inner" style={{ background: p.ink }} />
              </button>
            );
          })}
          <div className="custom-colors">
            <label title="自定义墨水色" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              墨
              <input
                type="color"
                className="color-input"
                aria-label="自定义墨水色"
                value={config.inkColor}
                onChange={(e) => onChange({ inkColor: e.target.value })}
              />
            </label>
            <label title="自定义背景色" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              底
              <input
                type="color"
                className="color-input"
                aria-label="自定义背景色"
                value={config.bgColor}
                onChange={(e) => onChange({ bgColor: e.target.value })}
              />
            </label>
          </div>
        </div>
        {contrastRatio < 4.5 && (
          <div className="contrast-warning" role="alert">
            当前配色对比度低于 4.5:1，部分老旧手机可能扫不出来，建议加深墨水色或调亮底色。
          </div>
        )}
      </div>

      {/* Theme Pack */}
      <div className="section-block">
        <div className="field-label">
          <span>涂鸦元素主题</span>
        </div>
        <div className="seg-grid" role="group" aria-label="涂鸦元素主题">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`seg-btn ${config.themePack === opt.id ? 'is-active' : ''}`}
              aria-pressed={config.themePack === opt.id}
              onClick={() => onChange({ themePack: opt.id })}
            >
              {opt.id === 'mix' && <Sparkles size={13} aria-hidden="true" />}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Center Hand-Drawn Label */}
      <div className="section-block">
        <div className="field-label">
          <label className="checkbox-label" htmlFor="center-text-toggle">
            <input
              id="center-text-toggle"
              type="checkbox"
              checked={config.showCenterText}
              onChange={(e) => onChange({ showCenterText: e.target.checked })}
            />
            <span>中央手写文字水印</span>
          </label>
        </div>
        {config.showCenterText && (
          <input
            type="text"
            className="text-input"
            aria-label="中央手写文字"
            maxLength={22}
            value={config.centerText}
            onChange={(e) => onChange({ centerText: e.target.value })}
            placeholder="输入短域名或昵称，例如 letschips.xyz"
          />
        )}
      </div>

      {/* Richness & Finder Style */}
      <div className="section-block">
        <div className="field-label">
          <span>大涂鸦数量</span>
        </div>
        <div className="seg-grid is-3" role="group" aria-label="大涂鸦数量">
          {RICHNESS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`seg-btn ${config.richness === opt.id ? 'is-active' : ''}`}
              aria-pressed={config.richness === opt.id}
              onClick={() => onChange({ richness: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="field-label" style={{ marginTop: 12 }}>
          <span>定位角样式</span>
        </div>
        <div className="seg-grid is-3" role="group" aria-label="定位角样式">
          {FINDER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`seg-btn ${config.finderStyle === opt.id ? 'is-active' : ''}`}
              aria-pressed={config.finderStyle === opt.id}
              onClick={() => onChange({ finderStyle: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="field-label" style={{ marginTop: 12 }}>
          <label htmlFor="wobble-range">手绘抖动感</label>
          <span>{WOBBLE_LABELS[config.wobble]}</span>
        </div>
        <input
          id="wobble-range"
          type="range"
          min={0}
          max={2}
          step={1}
          value={wobbleIndex}
          style={{ ['--progress' as string]: `${wobbleIndex * 50}%` }}
          className="range-slider"
          onChange={(e) => onChange({ wobble: WOBBLE_STOPS[Number(e.target.value)] || 'natural' })}
        />
      </div>

      {/* Shuffle */}
      <div className="section-block">
        <button type="button" className="shuffle-btn" onClick={onShuffle}>
          <Shuffle size={16} aria-hidden="true" />
          换一组涂鸦布局（当前 #{config.seed + 1}）
        </button>
      </div>
    </section>
  );
}
