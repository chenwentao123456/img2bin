export type SizeMode = 'original' | 'preset-336x480' | 'custom';

export type FitMode = 'cover' | 'contain' | 'stretch';

export type Anchor9 =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface CropOffset {
  /** Normalized pan offset along X axis in [-1, 1] relative to max overflow */
  x: number;
  /** Normalized pan offset along Y axis in [-1, 1] relative to max overflow */
  y: number;
}

export interface ConversionConfig {
  mode: SizeMode;
  width: number;
  height: number;
  lockAspect: boolean;
  fitMode: FitMode;
  anchor: Anchor9;
  /** 'transparent' or CSS hex color like '#000000' */
  padColor: string;
}

export interface ImageItem {
  id: string;
  file: File;
  name: string;
  outputName: string;
  objectUrl: string;
  bitmap: HTMLImageElement;
  srcWidth: number;
  srcHeight: number;
  /** Per-image manual drag offset used in cover mode */
  cropOffset: CropOffset;
  hasCustomOffset: boolean;
}

export interface BinHeaderInfo {
  magic: number;
  sizeWord: number;
  width: number;
  height: number;
  headerBytes: number;
  pixelBytes: number;
  totalBytes: number;
  expectedTotalBytes: number;
  pixelCount: number;
}

export interface HexByteItem {
  offset: number;
  hex: string;
  role: 'magic' | 'size' | 'b' | 'g' | 'r' | 'a';
  pixelIndex?: number;
}

export interface ParsedBinResult {
  ok: boolean;
  error?: string;
  warnings: string[];
  header: BinHeaderInfo | null;
  rgbaData: Uint8ClampedArray<ArrayBuffer> | null;
  buffer: ArrayBuffer;
}

export interface DrawRectResult {
  /** Source rectangle in original image pixels */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Destination rectangle in output canvas pixels */
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  /** Max panable source distance along X/Y (for cover drag feedback) */
  maxPanX: number;
  maxPanY: number;
}
