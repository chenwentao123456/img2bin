import { useEffect, useMemo, useRef, useState } from 'react';
import { BinViewer } from './components/BinViewer';
import { DropZone } from './components/DropZone';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { HeaderInspector } from './components/HeaderInspector';
import { PreviewCanvas } from './components/PreviewCanvas';
import { QueuePanel } from './components/QueuePanel';
import { SettingsPanel } from './components/SettingsPanel';
import {
  buildHeaderInfo,
  encodeImageDataToBin,
  replaceExtensionWithBin,
} from './lib/binCodec';
import { renderImageToCanvas } from './lib/crop';
import { loadImageFromFile } from './lib/format';
import type { ConversionConfig, CropOffset, ImageItem } from './lib/types';
import {
  createBinZip,
  triggerBlobDownload,
  triggerBufferDownload,
} from './lib/zipExport';

const DEFAULT_CONFIG: ConversionConfig = {
  mode: 'original',
  width: 336,
  height: 480,
  lockAspect: false,
  fitMode: 'cover',
  anchor: 'middle-center',
  padColor: 'transparent',
};

const THEME_STORAGE_KEY = 'img2bin:dark-mode';

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved !== null) return saved === '1';
  } catch {
    // Ignore storage errors
  }
  return false;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('convert');
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [items, setItems] = useState<ImageItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [config, setConfig] = useState<ConversionConfig>(DEFAULT_CONFIG);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportingZip, setExportingZip] = useState(false);

  const itemsRef = useRef<ImageItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.objectUrl));
    };
  }, []);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );

  const activeRendered = useMemo(() => {
    if (!selectedItem) return null;
    try {
      const rendered = renderImageToCanvas(
        selectedItem.bitmap,
        selectedItem.srcWidth,
        selectedItem.srcHeight,
        config,
        selectedItem.cropOffset,
        selectedItem.hasCustomOffset
      );
      const buffer = encodeImageDataToBin(rendered.imageData);
      const header = buildHeaderInfo(
        rendered.targetWidth,
        rendered.targetHeight,
        buffer.byteLength
      );
      return {
        canvas: rendered.canvas,
        buffer,
        header,
        error: null as string | null,
      };
    } catch (err) {
      return {
        canvas: null,
        buffer: null,
        header: null,
        error: err instanceof Error ? err.message : '渲染或编码失败',
      };
    }
  }, [selectedItem, config]);

  const handleAddFiles = async (files: File[]) => {
    setErrorMsg(null);
    const imageFiles = files.filter(
      (f) =>
        f.type.startsWith('image/') ||
        /\.(png|jpe?g|bmp|webp|gif|avif)$/i.test(f.name)
    );
    if (imageFiles.length === 0) {
      setErrorMsg('未检测到受支持的图片文件。');
      return;
    }

    const loaded: ImageItem[] = [];
    const failed: string[] = [];

    for (const file of imageFiles) {
      try {
        const { img, objectUrl, width, height } = await loadImageFromFile(file);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          name: file.name,
          outputName: replaceExtensionWithBin(file.name),
          objectUrl,
          bitmap: img,
          srcWidth: width,
          srcHeight: height,
          cropOffset: { x: 0, y: 0 },
          hasCustomOffset: false,
        });
      } catch {
        failed.push(file.name);
      }
    }

    if (failed.length > 0) {
      setErrorMsg(`以下图片无法解码：${failed.join('、')}`);
    }

    if (loaded.length > 0) {
      setItems((prev) => [...prev, ...loaded]);
      setSelectedId((prev) => prev ?? loaded[0].id);
    }
  };

  const handleRemove = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      const next = prev.filter((i) => i.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClear = () => {
    items.forEach((i) => URL.revokeObjectURL(i.objectUrl));
    setItems([]);
    setSelectedId(null);
    setErrorMsg(null);
  };

  const handleUpdateOffset = (id: string, offset: CropOffset) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, cropOffset: offset, hasCustomOffset: true }
          : item
      )
    );
  };

  const handleResetOffset = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, cropOffset: { x: 0, y: 0 }, hasCustomOffset: false }
          : item
      )
    );
  };

  const handleResetAllOffsets = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        cropOffset: { x: 0, y: 0 },
        hasCustomOffset: false,
      }))
    );
  };

  const handleDownloadOne = (item: ImageItem) => {
    try {
      const { imageData } = renderImageToCanvas(
        item.bitmap,
        item.srcWidth,
        item.srcHeight,
        config,
        item.cropOffset,
        item.hasCustomOffset
      );
      const buffer = encodeImageDataToBin(imageData);
      triggerBufferDownload(buffer, item.outputName);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '导出失败');
    }
  };

  const handleDownloadZip = async () => {
    if (items.length === 0 || exportingZip) return;
    setExportingZip(true);
    setErrorMsg(null);
    try {
      const entries = items.map((item) => {
        const { imageData } = renderImageToCanvas(
          item.bitmap,
          item.srcWidth,
          item.srcHeight,
          config,
          item.cropOffset,
          item.hasCustomOffset
        );
        return {
          name: item.outputName,
          buffer: encodeImageDataToBin(imageData),
        };
      });
      const zipBlob = await createBinZip(entries);
      triggerBlobDownload(zipBlob, `img2bin-${entries.length}.zip`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '打包 ZIP 失败');
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-canvas text-ink">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />

      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col p-4">
        {errorMsg && (
          <div className="mb-4 flex items-center justify-between rounded-gh border border-danger/30 bg-danger/10 px-4 py-2.5 text-[13px] text-ink">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="ml-4 font-medium text-accent hover:underline"
            >
              关闭
            </button>
          </div>
        )}

        {activeTab === 'inspect' ? (
          <BinViewer />
        ) : items.length === 0 ? (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 py-8">
            <div className="rounded-gh border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[20px] font-semibold leading-[1.3] tracking-tight text-ink">
                  图片转 BGRA .bin 工具
                </h2>
                <span className="gh-label-success px-[10px] py-[2px] text-[12px] font-medium leading-[1.4]">
                  纯本地处理
                </span>
              </div>
              <p className="mt-2 text-[14px] leading-[1.5] text-muted">
                兼容{' '}
                <code className="rounded-gh border border-line bg-canvas px-1.5 py-0.5 font-mono text-[13px] text-ink">
                  lite-image2bin.js
                </code>{' '}
                二进制格式 · 支持原始尺寸、
                <strong className="font-semibold text-ink">336×480</strong>{' '}
                预设、自定义像素与裁切缩放。
              </p>

              <pre className="mt-4 overflow-x-auto rounded-gh border border-line bg-canvas p-4 font-mono text-[13px] leading-[1.5] text-ink">
                <code>{`Offset  Length  Type          Description
0..3    4 B     Uint32 (LE)   Magic = 256 (0x00000100)
4..7    4 B     Uint32 (LE)   (width << 0) + (height << 16)
8..     W*H*4   Uint8[]       BGRA row-major pixel data`}</code>
              </pre>
            </div>

            <DropZone
              accept="image/*"
              multiple
              title="拖拽图片到此处，或点击选择文件"
              subtitle="支持 PNG / JPG / JPEG / BMP / WebP · 批量上传与一键打包 ZIP 下载"
              onFiles={handleAddFiles}
            />
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[240px_minmax(0,1fr)_280px]">
            <QueuePanel
              items={items}
              selectedId={selectedItem?.id ?? null}
              config={config}
              exportingZip={exportingZip}
              onSelect={setSelectedId}
              onAddFiles={handleAddFiles}
              onRemove={handleRemove}
              onClear={handleClear}
              onDownloadOne={handleDownloadOne}
              onDownloadZip={handleDownloadZip}
            />

            <div className="flex min-w-0 flex-col gap-6">
              {selectedItem && activeRendered?.error && (
                <div className="rounded-gh border border-danger/30 bg-danger/10 p-4 text-[13px] text-ink">
                  {activeRendered.error}
                </div>
              )}

              {selectedItem && activeRendered && !activeRendered.error && (
                <>
                  <PreviewCanvas
                    item={selectedItem}
                    config={config}
                    renderedCanvas={activeRendered.canvas}
                    totalBytes={activeRendered.header?.totalBytes ?? 0}
                    onUpdateOffset={(offset) =>
                      handleUpdateOffset(selectedItem.id, offset)
                    }
                    onResetOffset={() => handleResetOffset(selectedItem.id)}
                    onDownload={() => handleDownloadOne(selectedItem)}
                  />
                  {activeRendered.header && (
                    <HeaderInspector
                      header={activeRendered.header}
                      buffer={activeRendered.buffer}
                    />
                  )}
                </>
              )}
            </div>

            <SettingsPanel
              config={config}
              srcWidth={selectedItem?.srcWidth}
              srcHeight={selectedItem?.srcHeight}
              hasCustomOffset={selectedItem?.hasCustomOffset ?? false}
              onChange={setConfig}
              onResetCurrentOffset={() => {
                if (selectedItem) handleResetOffset(selectedItem.id);
              }}
              onResetAllOffsets={handleResetAllOffsets}
            />
          </div>
        )}
      </main>
    </div>
  );
}
