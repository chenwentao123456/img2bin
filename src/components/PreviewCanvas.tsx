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
      // Convert displayed CSS px delta into source image px delta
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

    // Moving mouse right moves the image right -> shifts source crop window left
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
    <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-medium text-ink">
              {item.outputName}
            </span>
            <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted">
              {target.width}×{target.height}
            </span>
            <span className="shrink-0 font-mono text-[10px] text-muted">
              {formatBytes(totalBytes)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {canDrag && (
            <span className="hidden items-center gap-1 rounded bg-accent/10 px-2 py-1 text-[11px] text-accent sm:inline-flex">
              <Move className="h-3 w-3" />
              拖拽微调裁切
            </span>
          )}
          {item.hasCustomOffset && canDrag && (
            <button
              type="button"
              onClick={onResetOffset}
              title="恢复对齐"
              className="flex h-7 items-center gap-1 rounded-md border border-line bg-surface px-2 text-[11px] text-muted transition hover:bg-subtle hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" />
              重置
            </button>
          )}
          <div className="flex items-center rounded-md border border-line bg-subtle p-0.5">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              title="适应窗口"
              className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] transition ${
                zoomMode === 'fit'
                  ? 'bg-surface font-medium text-ink shadow-sm'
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
              className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] transition ${
                zoomMode === '1:1'
                  ? 'bg-surface font-medium text-ink shadow-sm'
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
            className="flex h-7 items-center gap-1.5 rounded-md bg-accent px-2.5 text-[11px] font-medium text-white transition hover:bg-accent-hover"
          >
            <Download className="h-3.5 w-3.5" />
            下载 .bin
          </button>
        </div>
      </div>

      <div
        className={`relative flex min-h-[320px] flex-1 items-center justify-center overflow-auto bg-canvas/70 p-6 ${
          zoomMode === 'fit' ? 'max-h-[62vh]' : 'max-h-[62vh]'
        }`}
      >
        <div className="checkerboard relative inline-flex rounded border border-line shadow-sm">
          <canvas
            ref={displayCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block select-none touch-none ${
              zoomMode === 'fit'
                ? 'max-h-[50vh] max-w-full object-contain'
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
