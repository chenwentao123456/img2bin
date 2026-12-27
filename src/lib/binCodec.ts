import type { BinHeaderInfo, HexByteItem, ParsedBinResult } from './types';

export const BIN_HEADER_SIZE = 8;
export const BIN_BYTES_PER_PIXEL = 4;
export const BIN_MAGIC = 256; // 0x00000100 (LE: 00 01 00 00)
export const BIN_MAX_DIMENSION = 65535;

/**
 * Matches lite-image2bin.js extension replacement while also supporting
 * modern image extensions like .webp / .gif / .avif.
 */
export function replaceExtensionWithBin(filename: string): string {
  if (/(\.png|\.jpg|\.bmp|\.jpeg|\.webp|\.gif|\.avif)$/i.test(filename)) {
    return filename.replace(
      /(\.png|\.jpg|\.bmp|\.jpeg|\.webp|\.gif|\.avif)$/i,
      '.bin'
    );
  }
  const dot = filename.lastIndexOf('.');
  if (dot > 0) {
    return `${filename.slice(0, dot)}.bin`;
  }
  return `${filename}.bin`;
}

export function buildHeaderInfo(
  width: number,
  height: number,
  actualTotalBytes?: number,
  magic = BIN_MAGIC
): BinHeaderInfo {
  const safeW = Math.max(0, Math.floor(width));
  const safeH = Math.max(0, Math.floor(height));
  const sizeWord = (((safeW & 0xffff) << 0) + ((safeH & 0xffff) << 16)) >>> 0;
  const pixelCount = safeW * safeH;
  const pixelBytes = pixelCount * BIN_BYTES_PER_PIXEL;
  const expectedTotalBytes = BIN_HEADER_SIZE + pixelBytes;
  return {
    magic,
    sizeWord,
    width: safeW,
    height: safeH,
    headerBytes: BIN_HEADER_SIZE,
    pixelBytes,
    totalBytes: actualTotalBytes ?? expectedTotalBytes,
    expectedTotalBytes,
    pixelCount,
  };
}

/**
 * Encodes raw RGBA pixels (Uint8ClampedArray or Uint8Array) into the exact
 * binary format produced by lite-image2bin.js:
 * - Bytes 0..3: uint32 LE = 256
 * - Bytes 4..7: uint32 LE = (width << 0) + (height << 16)
 * - Bytes 8.. : BGRA row-major top-to-bottom left-to-right
 */
export function encodeRgbaToBin(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number
): ArrayBuffer {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > BIN_MAX_DIMENSION ||
    height > BIN_MAX_DIMENSION
  ) {
    throw new Error(
      `尺寸超出范围：${width}×${height}（必须为 1–${BIN_MAX_DIMENSION} 的整数）`
    );
  }

  const pixelBytes = width * height * BIN_BYTES_PER_PIXEL;
  if (rgba.length !== pixelBytes) {
    throw new Error(
      `像素数据长度不匹配：期望 ${pixelBytes} 字节，实际 ${rgba.length} 字节`
    );
  }

  const buffer = new ArrayBuffer(BIN_HEADER_SIZE + pixelBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  const sizeWord = ((width << 0) + (height << 16)) >>> 0;
  view.setUint32(0, BIN_MAGIC, true);
  view.setUint32(4, sizeWord, true);

  let dst = BIN_HEADER_SIZE;
  for (let src = 0; src < pixelBytes; src += 4) {
    bytes[dst] = rgba[src + 2]; // B
    bytes[dst + 1] = rgba[src + 1]; // G
    bytes[dst + 2] = rgba[src]; // R
    bytes[dst + 3] = rgba[src + 3]; // A
    dst += 4;
  }

  return buffer;
}

export function encodeImageDataToBin(imageData: ImageData): ArrayBuffer {
  return encodeRgbaToBin(imageData.data, imageData.width, imageData.height);
}

/**
 * Parses and validates a .bin ArrayBuffer back into header metadata + RGBA pixels.
 */
export function parseBin(buffer: ArrayBuffer): ParsedBinResult {
  const warnings: string[] = [];

  if (buffer.byteLength < BIN_HEADER_SIZE) {
    return {
      ok: false,
      error: `文件过小（${buffer.byteLength} 字节），至少需要 ${BIN_HEADER_SIZE} 字节头部。`,
      warnings,
      header: null,
      rgbaData: null,
      buffer,
    };
  }

  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const sizeWord = view.getUint32(4, true);
  const width = sizeWord & 0xffff;
  const height = (sizeWord >>> 16) & 0xffff;

  const header = buildHeaderInfo(width, height, buffer.byteLength, magic);

  if (magic !== BIN_MAGIC) {
    return {
      ok: false,
      error: `Magic 不匹配：期望 ${BIN_MAGIC} (0x00000100)，实际 ${magic} (0x${magic
        .toString(16)
        .padStart(8, '0')
        .toUpperCase()})。`,
      warnings,
      header,
      rgbaData: null,
      buffer,
    };
  }

  if (width === 0 || height === 0) {
    return {
      ok: false,
      error: `图像尺寸无效：${width}×${height}。`,
      warnings,
      header,
      rgbaData: null,
      buffer,
    };
  }

  if (buffer.byteLength !== header.expectedTotalBytes) {
    const diff = buffer.byteLength - header.expectedTotalBytes;
    const msg =
      diff < 0
        ? `像素数据不完整：缺少 ${Math.abs(diff)} 字节（期望 ${header.expectedTotalBytes}，实际 ${buffer.byteLength}）。`
        : `文件包含多余字节：多出 ${diff} 字节（期望 ${header.expectedTotalBytes}，实际 ${buffer.byteLength}）。`;
    return {
      ok: false,
      error: msg,
      warnings,
      header,
      rgbaData: null,
      buffer,
    };
  }

  const srcBytes = new Uint8Array(buffer);
  const rgbaData = new Uint8ClampedArray(header.pixelBytes);
  let src = BIN_HEADER_SIZE;
  for (let dst = 0; dst < header.pixelBytes; dst += 4) {
    rgbaData[dst] = srcBytes[src + 2]; // R
    rgbaData[dst + 1] = srcBytes[src + 1]; // G
    rgbaData[dst + 2] = srcBytes[src]; // B
    rgbaData[dst + 3] = srcBytes[src + 3]; // A
    src += 4;
  }

  return {
    ok: true,
    warnings,
    header,
    rgbaData,
    buffer,
  };
}

/**
 * Generates annotated hex dump entries for the first `byteLimit` bytes of a buffer.
 */
export function formatHexDump(
  buffer: ArrayBuffer,
  byteLimit = 32
): HexByteItem[] {
  const bytes = new Uint8Array(buffer);
  const count = Math.min(bytes.length, byteLimit);
  const items: HexByteItem[] = [];

  for (let i = 0; i < count; i++) {
    let role: HexByteItem['role'];
    let pixelIndex: number | undefined;
    if (i < 4) {
      role = 'magic';
    } else if (i < 8) {
      role = 'size';
    } else {
      const pOffset = i - 8;
      pixelIndex = Math.floor(pOffset / 4);
      const ch = pOffset % 4;
      role = ch === 0 ? 'b' : ch === 1 ? 'g' : ch === 2 ? 'r' : 'a';
    }
    items.push({
      offset: i,
      hex: bytes[i].toString(16).padStart(2, '0').toUpperCase(),
      role,
      pixelIndex,
    });
  }

  return items;
}
