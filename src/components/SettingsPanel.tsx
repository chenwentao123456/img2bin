import { ArrowLeftRight, Lock, RotateCcw, Unlock } from 'lucide-react';
import type { Anchor9, ConversionConfig, FitMode, SizeMode } from '../lib/types';

interface SettingsPanelProps {
  config: ConversionConfig;
  srcWidth?: number;
  srcHeight?: number;
  hasCustomOffset: boolean;
  onChange: (next: ConversionConfig) => void;
  onResetCurrentOffset: () => void;
  onResetAllOffsets: () => void;
}

const ANCHORS: { value: Anchor9; label: string }[] = [
  { value: 'top-left', label: '左上' },
  { value: 'top-center', label: '正上' },
  { value: 'top-right', label: '右上' },
  { value: 'middle-left', label: '左中' },
  { value: 'middle-center', label: '居中' },
  { value: 'middle-right', label: '右中' },
  { value: 'bottom-left', label: '左下' },
  { value: 'bottom-center', label: '正下' },
  { value: 'bottom-right', label: '右下' },
];

const PAD_PRESETS = [
  { value: 'transparent', label: '透明' },
  { value: '#000000', label: '黑色' },
  { value: '#ffffff', label: '白色' },
];

export function SettingsPanel({
  config,
  srcWidth,
  srcHeight,
  hasCustomOffset,
  onChange,
  onResetCurrentOffset,
  onResetAllOffsets,
}: SettingsPanelProps) {
  const isResizing = config.mode !== 'original';

  const setMode = (mode: SizeMode) => {
    if (mode === 'original') {
      onChange({ ...config, mode });
    } else if (mode === 'preset-336x480') {
      onChange({ ...config, mode, width: 336, height: 480 });
    } else {
      onChange({
        ...config,
        mode,
        width: config.width || srcWidth || 336,
        height: config.height || srcHeight || 480,
      });
    }
  };

  const handleWidthChange = (raw: string) => {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) {
      onChange({ ...config, width: 0 });
      return;
    }
    const clamped = Math.max(1, Math.min(65535, val));
    if (config.lockAspect && srcWidth && srcHeight) {
      const nextH = Math.max(
        1,
        Math.min(65535, Math.round((clamped * srcHeight) / srcWidth))
      );
      onChange({ ...config, mode: 'custom', width: clamped, height: nextH });
    } else {
      onChange({ ...config, mode: 'custom', width: clamped });
    }
  };

  const handleHeightChange = (raw: string) => {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) {
      onChange({ ...config, height: 0 });
      return;
    }
    const clamped = Math.max(1, Math.min(65535, val));
    if (config.lockAspect && srcWidth && srcHeight) {
      const nextW = Math.max(
        1,
        Math.min(65535, Math.round((clamped * srcWidth) / srcHeight))
      );
      onChange({ ...config, mode: 'custom', width: nextW, height: clamped });
    } else {
      onChange({ ...config, mode: 'custom', height: clamped });
    }
  };

  const swapDimensions = () => {
    onChange({
      ...config,
      width: config.height || 480,
      height: config.width || 336,
    });
  };

  const setFitMode = (fitMode: FitMode) => {
    onChange({ ...config, fitMode });
  };

  return (
    <aside className="flex h-full flex-col gap-4 overflow-y-auto rounded-gh border border-line bg-surface p-4">
      <div>
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.02em] text-muted">
          输出尺寸
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => setMode('original')}
            className={`relative flex h-8 items-center justify-between rounded-gh border px-3 text-left text-[13px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              config.mode === 'original'
                ? 'border-accent bg-canvas font-medium text-accent'
                : 'border-line bg-surface text-ink hover:bg-canvas'
            }`}
          >
            <span>原始尺寸（默认）</span>
            <span className="font-mono text-[12px] text-muted">
              {srcWidth && srcHeight ? `${srcWidth}×${srcHeight}` : '原样'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode('preset-336x480')}
            className={`relative flex h-8 items-center justify-between rounded-gh border px-3 text-left text-[13px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              config.mode === 'preset-336x480'
                ? 'border-accent bg-canvas font-medium text-accent'
                : 'border-line bg-surface text-ink hover:bg-canvas'
            }`}
          >
            <span>预设 336 × 480</span>
            <span className="font-mono text-[12px] text-muted">
              {config.mode === 'preset-336x480' &&
              config.width === 480 &&
              config.height === 336
                ? '480×336'
                : '336×480'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`relative flex h-8 items-center justify-between rounded-gh border px-3 text-left text-[13px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              config.mode === 'custom'
                ? 'border-accent bg-canvas font-medium text-accent'
                : 'border-line bg-surface text-ink hover:bg-canvas'
            }`}
          >
            <span>自定义像素尺寸</span>
            <span className="font-mono text-[12px] text-muted">1–65535</span>
          </button>
        </div>

        {isResizing && (
          <div className="mt-3 rounded-gh border border-line bg-canvas p-3">
            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="mb-1 block text-[12px] font-medium text-muted">
                  宽度 (px)
                </span>
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={config.width || ''}
                  onChange={(e) => handleWidthChange(e.target.value)}
                  className="h-8 w-full rounded-gh border border-line bg-surface px-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent"
                />
              </label>

              <button
                type="button"
                onClick={swapDimensions}
                title="交换宽高"
                className="gh-btn-secondary flex h-8 w-8 shrink-0 items-center justify-center text-muted hover:text-ink"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>

              <label className="flex-1">
                <span className="mb-1 block text-[12px] font-medium text-muted">
                  高度 (px)
                </span>
                <input
                  type="number"
                  min={1}
                  max={65535}
                  value={config.height || ''}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  className="h-8 w-full rounded-gh border border-line bg-surface px-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent"
                />
              </label>
            </div>

            {config.mode === 'custom' && (
              <button
                type="button"
                onClick={() =>
                  onChange({ ...config, lockAspect: !config.lockAspect })
                }
                className="mt-2.5 flex items-center gap-1.5 text-[12px] text-muted transition-colors duration-[80ms] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {config.lockAspect ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-accent" />
                    <span className="font-medium text-accent">
                      已锁定当前图片宽高比
                    </span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5" />
                    <span>自由调整宽高（点击锁定比例）</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {isResizing && (
        <div className="border-t border-line pt-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.02em] text-muted">
            裁切与缩放方式
          </h2>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-gh border border-line bg-canvas p-1">
            {(
              [
                { id: 'cover', label: '裁切填充' },
                { id: 'contain', label: '完整缩放' },
                { id: 'stretch', label: '拉伸铺满' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFitMode(opt.id)}
                className={`h-7 rounded-gh text-[12px] font-medium transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  config.fitMode === opt.id
                    ? 'border border-line bg-surface text-ink'
                    : 'border border-transparent text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {config.fitMode === 'cover' && (
            <div className="mt-3 space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[12px] font-medium text-muted">
                    九宫格对齐（全局默认）
                  </span>
                  {hasCustomOffset && (
                    <button
                      type="button"
                      onClick={onResetCurrentOffset}
                      className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      重置当前拖拽
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-gh border border-line bg-canvas p-1.5">
                  {ANCHORS.map((a) => {
                    const active = config.anchor === a.value;
                    return (
                      <button
                        key={a.value}
                        type="button"
                        onClick={() => {
                          onChange({ ...config, anchor: a.value });
                        }}
                        title={a.label}
                        className={`flex h-7 items-center justify-center rounded-gh border text-[12px] transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                          active
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-surface text-muted hover:text-ink'
                        }`}
                      >
                        <span
                          className={`gh-dot h-1.5 w-1.5 ${
                            active ? 'bg-white' : 'bg-current opacity-60'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="rounded-gh border border-line bg-canvas px-2.5 py-2 text-[12px] leading-[1.5] text-muted">
                在中间预览画布上可直接<strong className="font-semibold text-ink">按住拖拽</strong>微调当前图片的裁切位置（每张图独立记忆偏移）。
              </p>
              <button
                type="button"
                onClick={onResetAllOffsets}
                className="gh-btn-secondary w-full py-1.5 text-[12px] font-medium text-ink"
              >
                全部恢复为当前九宫格对齐
              </button>
            </div>
          )}

          {config.fitMode === 'contain' && (
            <div className="mt-3 space-y-2.5">
              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">
                  留边填充背景色
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAD_PRESETS.map((p) => {
                    const active = config.padColor === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() =>
                          onChange({ ...config, padColor: p.value })
                        }
                        className={`flex h-8 items-center justify-center gap-1.5 rounded-gh border px-2 text-[12px] font-medium transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                          active
                            ? 'border-accent bg-canvas text-accent'
                            : 'border-line bg-surface text-ink hover:bg-canvas'
                        }`}
                      >
                        <span
                          className={`h-3 w-3 rounded-[3px] border border-line ${
                            p.value === 'transparent' ? 'checkerboard' : ''
                          }`}
                          style={
                            p.value === 'transparent'
                              ? undefined
                              : { backgroundColor: p.value }
                          }
                        />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between rounded-gh border border-line bg-canvas px-2.5 py-1.5 text-[12px]">
                <span className="font-medium text-muted">自定义颜色</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-ink">
                    {config.padColor === 'transparent'
                      ? '透明'
                      : config.padColor.toUpperCase()}
                  </span>
                  <input
                    type="color"
                    value={
                      config.padColor === 'transparent'
                        ? '#000000'
                        : config.padColor
                    }
                    onChange={(e) =>
                      onChange({ ...config, padColor: e.target.value })
                    }
                    className="h-5 w-7 cursor-pointer rounded-[3px] border border-line bg-transparent p-0"
                  />
                </div>
              </label>

              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">
                  内容对齐位置
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-gh border border-line bg-canvas p-1.5">
                  {ANCHORS.map((a) => {
                    const active = config.anchor === a.value;
                    return (
                      <button
                        key={a.value}
                        type="button"
                        onClick={() => onChange({ ...config, anchor: a.value })}
                        title={a.label}
                        className={`flex h-7 items-center justify-center rounded-gh border transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                          active
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-surface text-muted hover:text-ink'
                        }`}
                      >
                        <span
                          className={`gh-dot h-1.5 w-1.5 ${
                            active ? 'bg-white' : 'bg-current opacity-60'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {config.fitMode === 'stretch' && (
            <p className="mt-3 rounded-gh border border-line bg-canvas px-2.5 py-2 text-[12px] leading-[1.5] text-muted">
              忽略原图宽高比，直接拉伸铺满目标尺寸。适合纯色图标或已预缩放的素材。
            </p>
          )}
        </div>
      )}

      <div className="mt-auto border-t border-line pt-4">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.02em] text-muted">
          编码协议（lite-image2bin）
        </h3>
        <pre className="mt-2 overflow-x-auto rounded-gh border border-line bg-canvas p-3 font-mono text-[12px] leading-[1.5] text-ink">
          <code>{`Header: 8 B (LE Uint32 × 2)
Magic:  256 (0x00000100)
Size:   (W << 0) + (H << 16)
Pixels: BGRA (4 B/px)`}</code>
        </pre>
      </div>
    </aside>
  );
}
