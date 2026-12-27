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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <DropZone
        accept=".bin,application/octet-stream"
        compact={loaded !== null}
        title={
          loaded ? '选择其他 .bin 文件进行预览校验' : '拖入或点击选择 .bin 文件'
        }
        subtitle="校验 8 字节头部（Magic=256、宽高）与 BGRA 像素长度，并在棋盘格上还原图像"
        onFiles={handleFiles}
      />

      {loaded && (
        <>
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-gh border px-4 py-3 ${
              loaded.result.ok
                ? 'border-success/30 bg-success/10 text-ink'
                : 'border-danger/30 bg-danger/10 text-ink'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {loaded.result.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[13px] font-semibold text-ink">
                    {loaded.name}
                  </span>
                  <span
                    className={`px-[10px] py-[2px] text-[12px] font-medium leading-[1.4] ${
                      loaded.result.ok ? 'gh-label-success' : 'gh-label-danger'
                    }`}
                  >
                    {loaded.result.ok ? '校验通过' : '校验失败'}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {loaded.result.ok && loaded.result.header
                    ? `${loaded.result.header.width} × ${loaded.result.header.height} px · ${formatBytes(
                        loaded.size
                      )} · 符合 lite-image2bin 格式与 BGRA 像素长度`
                    : loaded.result.error}
                </p>
              </div>
            </div>

            {loaded.result.ok && (
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-gh border border-line bg-surface p-0.5">
                  <button
                    type="button"
                    onClick={() => setZoomMode('fit')}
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
                  onClick={exportPng}
                  className="gh-btn-primary flex h-8 items-center gap-1.5 px-4 py-[5px] text-[14px] font-medium"
                >
                  <Download className="h-4 w-4" />
                  导出 PNG
                </button>
              </div>
            )}
          </div>

          {loaded.result.ok && (
            <div className="flex max-h-[60vh] min-h-[300px] items-center justify-center overflow-auto rounded-gh border border-line bg-surface p-6">
              <div className="checkerboard inline-flex rounded-gh border border-line">
                <canvas
                  ref={canvasRef}
                  className={
                    zoomMode === 'fit'
                      ? 'max-h-[48vh] max-w-full object-contain'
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
