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
    <aside className="flex h-full flex-col rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            图片队列 ({items.length})
          </h2>
          {items.length > 0 && (
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              预计总计 {formatBytes(totalBytes)}
            </p>
          )}
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            title="清空队列"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted transition hover:bg-subtle hover:text-rose-600 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3 w-3" />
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
          subtitle="拖拽或点击多选 (PNG/JPG/BMP/WebP)"
          onFiles={onAddFiles}
        />
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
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
              onClick={() => onSelect(item.id)}
              className={`group flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 transition ${
                active
                  ? 'border-accent bg-accent/5'
                  : 'border-transparent bg-subtle/50 hover:border-line hover:bg-subtle'
              }`}
            >
              <div className="checkerboard h-11 w-11 shrink-0 overflow-hidden rounded border border-line">
                <img
                  src={item.objectUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-xs font-medium text-ink"
                  title={item.name}
                >
                  {item.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-muted">
                  <span>
                    {item.srcWidth}×{item.srcHeight}
                  </span>
                  {(target.width !== item.srcWidth ||
                    target.height !== item.srcHeight) && (
                    <span className="text-accent">
                      → {target.width}×{target.height}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-muted">
                  {formatBytes(outBytes)}
                  {item.hasCustomOffset &&
                    config.mode !== 'original' &&
                    config.fitMode === 'cover' && (
                      <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                        已微调
                      </span>
                    )}
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadOne(item);
                  }}
                  title={`下载 ${item.outputName}`}
                  className="flex h-6 w-6 items-center justify-center rounded border border-line bg-surface text-muted transition hover:border-accent hover:text-accent"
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
                  className="flex h-6 w-6 items-center justify-center rounded border border-transparent text-muted transition hover:bg-surface hover:text-rose-600 dark:hover:text-rose-400"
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-accent-hover disabled:opacity-60"
          >
            <FileArchive className="h-4 w-4" />
            {exportingZip
              ? '正在打包 ZIP...'
              : `打包下载全部 (${items.length} 个 .bin)`}
          </button>
        </div>
      )}
    </aside>
  );
}
