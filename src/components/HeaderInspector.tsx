import { formatHexDump } from '../lib/binCodec';
import { formatBytes, formatHex32 } from '../lib/format';
import type { BinHeaderInfo, HexByteItem } from '../lib/types';

interface HeaderInspectorProps {
  header: BinHeaderInfo;
  buffer: ArrayBuffer | null;
  title?: string;
}

const roleBadgeClass: Record<HexByteItem['role'], string> = {
  magic:
    'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
  size: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  b: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  g: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  r: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  a: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
};

const roleLabel: Record<HexByteItem['role'], string> = {
  magic: 'Magic (Uint32 LE)',
  size: 'Width/Height (Uint16 LE × 2)',
  b: 'B',
  g: 'G',
  r: 'R',
  a: 'A',
};

export function HeaderInspector({
  header,
  buffer,
  title = '文件头与字节预览',
}: HeaderInspectorProps) {
  const hexItems = buffer ? formatHexDump(buffer, 32) : [];

  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          {title}
        </h3>
        <span className="font-mono text-[11px] text-muted">
          {formatBytes(header.totalBytes)} ({header.totalBytes.toLocaleString()} B)
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
        <div className="rounded-lg bg-subtle px-3 py-2">
          <dt className="text-[11px] text-muted">Magic (0..3)</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            {header.magic}{' '}
            <span className="text-[10px] text-muted">
              {formatHex32(header.magic)}
            </span>
          </dd>
        </div>
        <div className="rounded-lg bg-subtle px-3 py-2">
          <dt className="text-[11px] text-muted">Size Word (4..7)</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            {formatHex32(header.sizeWord)}
          </dd>
        </div>
        <div className="rounded-lg bg-subtle px-3 py-2">
          <dt className="text-[11px] text-muted">输出分辨率</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            {header.width} × {header.height}
          </dd>
        </div>
        <div className="rounded-lg bg-subtle px-3 py-2">
          <dt className="text-[11px] text-muted">结构拆分</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">
            8 B + {formatBytes(header.pixelBytes)}
          </dd>
        </div>
      </dl>

      {hexItems.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
            <span>前 {hexItems.length} 字节 Hex Dump（8B Header + 首批像素）</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-blue-500/60" /> Magic
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-purple-500/60" /> Size
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-sky-500/60" /> B
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-emerald-500/60" /> G
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-rose-500/60" /> R
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-sm bg-amber-500/60" /> A
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 font-mono text-[11px]">
            {hexItems.map((b) => (
              <span
                key={b.offset}
                title={`Offset ${b.offset} (0x${b.offset
                  .toString(16)
                  .padStart(2, '0')}) · ${roleLabel[b.role]}${
                  b.pixelIndex !== undefined ? ` #${b.pixelIndex}` : ''
                }`}
                className={`rounded border px-1.5 py-0.5 leading-none ${roleBadgeClass[b.role]}`}
              >
                {b.hex}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
