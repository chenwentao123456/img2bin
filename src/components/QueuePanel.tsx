import { Download, FileArchive, Trash2, X } from 'lucide-react';
import { BIN_BYTES_PER_PIXEL, BIN_HEADER_SIZE } from '../lib/binCodec';
import { resolveTargetSize } from '../lib/crop';
import { formatBytes } from '../lib/format';
import type { ConversionConfig, ImageItem } from '../lib/types';
import { DropZone } from './DropZone';

interface QueuePanelProps {
  items: ImageItem[];
  selectedId: string | null;
  config: ConversionConfig;
  exportingZip: boolean;
  onSelect: (id: string) => void;
  onAddFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onDownloadOne: (item: ImageItem) => void;
  onDownloadZip: () => void;
}

export function QueuePanel({
  items,
  selectedId,
  config,
  exportingZip,
  onSelect,
  onAddFiles,
  onRemove,
  onClear,
  onDownloadOne,
  onDownloadZip,
}: QueuePanelProps) {
  const totalBytes = items.reduce((sum, item) => {
    const t = resolveTargetSize(item.srcWidth, item.srcHeight, config);
    return sum + BIN_HEADER_SIZE + t.width * t.height * BIN_BYTES_PER_PIXEL;
  }, 0);

  return (
    <aside className="flex h-full flex-col rounded-gh border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.02em] text-muted">
            图片队列 ({items.length})
          </h2>
          {items.length > 0 && (
            <p className="mt-0.5 font-mono text-[12px] text-muted">
              总计 {formatBytes(totalBytes)}
            </p>
          )}
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            title="清空队列"
            className="flex items-center gap-1 rounded-gh px-2 py-1 text-[12px] font-medium text-muted transition-colors duration-[80ms] hover:bg-canvas hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空
          </button>
        )}
      </div>

      <div className="p-3">
        <DropZone
          accept="image/*"
          multiple
          compact
          title="继续添加图片"
          subtitle="PNG / JPG / BMP / WebP"
          onFiles={onAddFiles}
        />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {items.map((item) => {
          const active = item.id === selectedId;
          const target = resolveTargetSize(
            item.srcWidth,
            item.srcHeight,
            config
          );
          const outBytes =
            BIN_HEADER_SIZE +
            target.width * target.height * BIN_BYTES_PER_PIXEL;

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
              className={`group relative flex cursor-pointer items-center gap-2 rounded-gh px-2 py-2 transition-colors duration-[80ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                active
                  ? 'bg-canvas text-ink'
                  : 'text-ink hover:bg-canvas/70'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-[1px] bg-accent"
                />
              )}

              <div className="checkerboard h-10 w-10 shrink-0 overflow-hidden rounded-gh border border-line">
                <img
                  src={item.objectUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-[13px] leading-[1.3] ${
                    active ? 'font-semibold text-accent' : 'font-medium text-ink group-hover:underline'
                  }`}
                  title={item.name}
                >
                  {item.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted">
                  <span>
                    {item.srcWidth}×{item.srcHeight}
                  </span>
                  {(target.width !== item.srcWidth ||
                    target.height !== item.srcHeight) && (
                    <span className="text-accent">
                      →{target.width}×{target.height}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-muted">
                  <span>{formatBytes(outBytes)}</span>
                  {item.hasCustomOffset &&
                    config.mode !== 'original' &&
                    config.fitMode === 'cover' && (
                      <span className="gh-label-warning px-1.5 py-0 font-sans text-[10px] font-medium leading-[1.5]">
                        已微调
                      </span>
                    )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadOne(item);
                  }}
                  title={`下载 ${item.outputName}`}
                  className="gh-btn-secondary flex h-6 w-6 items-center justify-center text-muted hover:text-accent"
                >
                  <Download className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.id);
                  }}
                  title="移除"
                  className="flex h-6 w-6 items-center justify-center rounded-gh text-muted transition-colors duration-[80ms] hover:bg-surface hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {items.length > 0 && (
        <div className="border-t border-line p-3">
          <button
            type="button"
            disabled={exportingZip}
            onClick={onDownloadZip}
            className="gh-btn-primary flex w-full items-center justify-center gap-2 px-4 py-[5px] text-[14px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FileArchive className="h-4 w-4" />
            {exportingZip
              ? '正在打包 ZIP...'
              : `打包下载 (${items.length})`}
          </button>
        </div>
      )}
    </aside>
  );
}
