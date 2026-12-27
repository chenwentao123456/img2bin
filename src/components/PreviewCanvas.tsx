import { useEffect, useRef, useState } from 'react';
import { Download, Maximize2, Move, RotateCcw, ZoomIn } from 'lucide-react';
import {
  anchorToOffset,
  clamp,
  computeDrawRect,
  resolveTargetSize,
} from '../lib/crop';
import { formatBytes } from '../lib/format';
import type { ConversionConfig, CropOffset, ImageItem } from '../lib/types';

interface PreviewCanvasProps {
  item: ImageItem;
  config: ConversionConfig;
  renderedCanvas: HTMLCanvasElement | null;
  totalBytes: number;
  onUpdateOffset: (offset: CropOffset) => void;
  onResetOffset: () => void;
  onDownload: () => void;
}

export function PreviewCanvas({
  item,
  config,
  renderedCanvas,
  totalBytes,
  onUpdateOffset,
  onResetOffset,
  onDownload,
}: PreviewCanvasProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | '1:1'>('fit');
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startOffset: CropOffset;
    maxPanX: number;
    maxPanY: number;
    scaleX: number;
    scaleY: number;
  } | null>(null);

  const target = resolveTargetSize(item.srcWidth, item.srcHeight, config);
  const drawRect =
    config.mode !== 'original' && config.fitMode === 'cover'
      ? computeDrawRect(
          item.srcWidth,
          item.srcHeight,
          target.width,
          target.height,
          'cover',
          config.anchor,
          item.cropOffset,
          item.hasCustomOffset
        )
      : null;

  const canDrag =
    config.mode !== 'original' &&
    config.fitMode === 'cover' &&
    drawRect !== null &&
    (drawRect.maxPanX > 0.5 || drawRect.maxPanY > 0.5);

  useEffect(() => {
    const dest = displayCanvasRef.current;
    if (!dest || !renderedCanvas) return;
    dest.width = renderedCanvas.width;
    dest.height = renderedCanvas.height;
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(renderedCanvas, 0, 0);
  }, [renderedCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDrag || !drawRect || !displayCanvasRef.current) return;
    e.preventDefault();
    const rect = displayCanvasRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const startOffset = item.hasCustomOffset
      ? item.cropOffset
      : anchorToOffset(config.anchor);

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOffset,
      maxPanX: drawRect.maxPanX,
      maxPanY: drawRect.maxPanY,
      scaleX: drawRect.sw / rect.width,
      scaleY: drawRect.sh / rect.height,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ds = dragStateRef.current;
    if (!ds) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;

    let nextX = ds.startOffset.x;
    let nextY = ds.startOffset.y;

    if (ds.maxPanX > 0.5) {
      const srcDeltaX = -dx * ds.scaleX;
      nextX = clamp(ds.startOffset.x + (srcDeltaX / ds.maxPanX) * 2, -1, 1);
    }
    if (ds.maxPanY > 0.5) {
      const srcDeltaY = -dy * ds.scaleY;
      nextY = clamp(ds.startOffset.y + (srcDeltaY / ds.maxPanY) * 2, -1, 1);
    }

    onUpdateOffset({ x: nextX, y: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-gh border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-[13px] font-semibold text-ink">
            {item.outputName}
          </span>
          <span className="gh-label-info shrink-0 px-[10px] py-[2px] font-mono text-[12px] font-medium leading-[1.4]">
            {target.width}×{target.height}
          </span>
          <span className="shrink-0 font-mono text-[12px] text-muted">
            {formatBytes(totalBytes)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDrag && (
            <span className="gh-label-warning hidden items-center gap-1 px-[10px] py-[2px] text-[12px] font-medium leading-[1.4] sm:inline-flex">
              <Move className="h-3 w-3" />
              拖拽微调裁切
            </span>
          )}
          {item.hasCustomOffset && canDrag && (
            <button
              type="button"
              onClick={onResetOffset}
              title="恢复对齐"
              className="gh-btn-secondary flex h-8 items-center gap-1 px-2.5 text-[12px] font-medium text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </button>
          )}
          <div className="flex items-center rounded-gh border border-line bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              title="适应窗口"
              className={`flex h-7 items-center gap-1 rounded-[4px] px-2 text-[12px] font-medium transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                zoomMode === 'fit'
                  ? 'bg-canvas text-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Maximize2 className="h-3 w-3" />
              适应
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('1:1')}
              title="原始像素 1:1"
              className={`flex h-7 items-center gap-1 rounded-[4px] px-2 text-[12px] font-medium transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                zoomMode === '1:1'
                  ? 'bg-canvas text-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <ZoomIn className="h-3 w-3" />
              1:1
            </button>
          </div>
          <button
            type="button"
            onClick={onDownload}
            className="gh-btn-primary flex h-8 items-center gap-1.5 px-4 py-[5px] text-[14px] font-medium"
          >
            <Download className="h-4 w-4" />
            下载 .bin
          </button>
        </div>
      </div>

      <div className="relative flex max-h-[60vh] min-h-[320px] flex-1 items-center justify-center overflow-auto bg-surface p-6">
        <div className="checkerboard relative inline-flex rounded-gh border border-line">
          <canvas
            ref={displayCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block select-none touch-none ${
              zoomMode === 'fit'
                ? 'max-h-[48vh] max-w-full object-contain'
                : 'pixelated max-w-none'
            } ${
              canDrag
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
