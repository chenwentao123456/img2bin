import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatHexDump } from '../lib/binCodec';
import { formatBytes, formatHex32 } from '../lib/format';
import type { BinHeaderInfo, HexByteItem } from '../lib/types';

interface HeaderInspectorProps {
  header: BinHeaderInfo;
  buffer: ArrayBuffer | null;
  title?: string;
}

const roleBadgeClass: Record<HexByteItem['role'], string> = {
  magic: 'gh-label-info',
  size: 'border border-line bg-surface text-ink',
  b: 'gh-label-info',
  g: 'gh-label-success',
  r: 'gh-label-danger',
  a: 'gh-label-warning',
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
  const [copied, setCopied] = useState(false);
  const hexItems = buffer ? formatHexDump(buffer, 32) : [];

  const handleCopyHex = async () => {
    if (hexItems.length === 0) return;
    const text = hexItems.map((item) => item.hex).join(' ');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  return (
    <section className="rounded-gh border border-line bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.02em] text-muted">
          {title}
        </h3>
        <span className="font-mono text-[12px] text-muted">
          {formatBytes(header.totalBytes)} ({header.totalBytes.toLocaleString()} B)
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4">
        <div className="rounded-gh border border-line bg-canvas px-3 py-2">
          <dt className="text-[12px] font-medium text-muted">Magic (0..3)</dt>
          <dd className="mt-0.5 font-mono text-[13px] text-ink">
            {header.magic}{' '}
            <span className="text-[12px] text-muted">
              {formatHex32(header.magic)}
            </span>
          </dd>
        </div>
        <div className="rounded-gh border border-line bg-canvas px-3 py-2">
          <dt className="text-[12px] font-medium text-muted">Size Word (4..7)</dt>
          <dd className="mt-0.5 font-mono text-[13px] text-ink">
            {formatHex32(header.sizeWord)}
          </dd>
        </div>
        <div className="rounded-gh border border-line bg-canvas px-3 py-2">
          <dt className="text-[12px] font-medium text-muted">输出分辨率</dt>
          <dd className="mt-0.5 font-mono text-[13px] text-ink">
            {header.width} × {header.height}
          </dd>
        </div>
        <div className="rounded-gh border border-line bg-canvas px-3 py-2">
          <dt className="text-[12px] font-medium text-muted">结构拆分</dt>
          <dd className="mt-0.5 font-mono text-[13px] text-ink">
            8 B + {formatBytes(header.pixelBytes)}
          </dd>
        </div>
      </dl>

      {hexItems.length > 0 && (
        <div className="mt-4 rounded-gh border border-line bg-canvas p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
            <span>
              前 {hexItems.length} 字节 Hex Dump（8B Header + 首批 BGRA 像素）
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <i className="gh-dot h-2 w-2 bg-accent" /> Magic/B
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="gh-dot h-2 w-2 border border-line bg-surface" /> Size
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="gh-dot h-2 w-2 bg-success" /> G
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="gh-dot h-2 w-2 bg-danger" /> R
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="gh-dot h-2 w-2 bg-warning" /> A
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyHex}
                className="gh-btn-secondary inline-flex h-6 items-center gap-1 px-2 text-[12px] font-medium text-muted hover:text-ink"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-success" />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    复制
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="flex flex-wrap gap-1 font-mono text-[13px] leading-[1.5]">
              {hexItems.map((b) => (
                <span
                  key={b.offset}
                  title={`Offset ${b.offset} (0x${b.offset
                    .toString(16)
                    .padStart(2, '0')}) · ${roleLabel[b.role]}${
                    b.pixelIndex !== undefined ? ` #${b.pixelIndex}` : ''
                  }`}
                  className={`rounded-gh px-1.5 py-0.5 leading-none ${roleBadgeClass[b.role]}`}
                >
                  {b.hex}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
