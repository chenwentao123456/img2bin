import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Maximize2,
  ZoomIn,
} from 'lucide-react';
import { parseBin } from '../lib/binCodec';
import { formatBytes } from '../lib/format';
import type { ParsedBinResult } from '../lib/types';
import { triggerBlobDownload } from '../lib/zipExport';
import { DropZone } from './DropZone';
import { HeaderInspector } from './HeaderInspector';

interface LoadedBin {
  name: string;
  size: number;
  result: ParsedBinResult;
}

export function BinViewer() {
  const [loaded, setLoaded] = useState<LoadedBin | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | '1:1'>('fit');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const result = parseBin(buffer);
    setLoaded({
      name: file.name,
      size: file.size,
      result,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded || !loaded.result.ok) return;
    const { header, rgbaData } = loaded.result;
    if (!header || !rgbaData) return;
    canvas.width = header.width;
    canvas.height = header.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imageData = new ImageData(rgbaData, header.width, header.height);
    ctx.putImageData(imageData, 0, 0);
  }, [loaded]);

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const outName = loaded.name.replace(/\.bin$/i, '') + '.png';
      triggerBlobDownload(blob, outName);
    }, 'image/png');
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <DropZone
        accept=".bin,application/octet-stream"
        compact={loaded !== null}
        title={loaded ? '选择其他 .bin 文件进行预览校验' : '拖入或点击选择 .bin 文件'}
        subtitle="将校验 8 字节头部（Magic=256、宽高）与 BGRA 像素长度，并在棋盘格上还原图像"
        onFiles={handleFiles}
      />

      {loaded && (
        <>
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
              loaded.result.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {loaded.result.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div>
                <p className="text-xs font-semibold">
                  {loaded.name} ·{' '}
                  {loaded.result.ok ? '校验通过（格式完全符合 lite-image2bin）' : '校验未通过'}
                </p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  {loaded.result.ok && loaded.result.header
                    ? `${loaded.result.header.width} × ${loaded.result.header.height} px · ${formatBytes(
                        loaded.size
                      )} · BGRA 像素数据完整`
                    : loaded.result.error}
                </p>
              </div>
            </div>

            {loaded.result.ok && (
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-md border border-line bg-surface p-0.5 text-ink">
                  <button
                    type="button"
                    onClick={() => setZoomMode('fit')}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ${
                      zoomMode === 'fit'
                        ? 'bg-subtle font-medium'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Maximize2 className="h-3 w-3" />
                    适应
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMode('1:1')}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ${
                      zoomMode === '1:1'
                        ? 'bg-subtle font-medium'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <ZoomIn className="h-3 w-3" />
                    1:1
                  </button>
                </div>
                <button
                  type="button"
                  onClick={exportPng}
                  className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-[11px] font-medium text-white shadow-sm transition hover:bg-accent-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  导出为 PNG
                </button>
              </div>
            )}
          </div>

          {loaded.result.ok && (
            <div className="flex min-h-[300px] max-h-[60vh] items-center justify-center overflow-auto rounded-xl border border-line bg-canvas/70 p-6">
              <div className="checkerboard inline-flex rounded border border-line shadow-sm">
                <canvas
                  ref={canvasRef}
                  className={
                    zoomMode === 'fit'
                      ? 'max-h-[50vh] max-w-full object-contain'
                      : 'pixelated max-w-none'
                  }
                />
              </div>
            </div>
          )}

          {loaded.result.header && (
            <HeaderInspector
              title="已解析的文件头与 Hex Dump"
              header={loaded.result.header}
              buffer={loaded.result.buffer}
            />
          )}
        </>
      )}
    </div>
  );
}
