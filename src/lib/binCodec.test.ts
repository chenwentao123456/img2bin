import { describe, expect, it } from 'vitest';
import {
  BIN_HEADER_SIZE,
  BIN_MAGIC,
  encodeRgbaToBin,
  formatHexDump,
  parseBin,
  replaceExtensionWithBin,
} from './binCodec';

describe('binCodec', () => {
  it('encodes header and BGRA pixels identically to lite-image2bin.js', () => {
    // 2x1 image:
    // pixel 0: R=255, G=0,   B=0,  A=255 -> BGRA: 00 00 FF FF
    // pixel 1: R=10,  G=20,  B=30, A=128 -> BGRA: 1E 14 0A 80
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255,
      10, 20, 30, 128,
    ]);
    const buf = encodeRgbaToBin(rgba, 2, 1);
    const bytes = Array.from(new Uint8Array(buf));

    expect(bytes).toEqual([
      // Magic = 256 (0x00000100 LE)
      0x00, 0x01, 0x00, 0x00,
      // Size = (2 << 0) + (1 << 16) = 0x00010002 LE
      0x02, 0x00, 0x01, 0x00,
      // BGRA pixel 0
      0x00, 0x00, 0xff, 0xff,
      // BGRA pixel 1
      0x1e, 0x14, 0x0a, 0x80,
    ]);
  });

  it('round-trips encodeRgbaToBin -> parseBin losslessly', () => {
    const width = 3;
    const height = 2;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < rgba.length; i++) {
      rgba[i] = (i * 37) % 256;
    }

    const buf = encodeRgbaToBin(rgba, width, height);
    const parsed = parseBin(buf);

    expect(parsed.ok).toBe(true);
    expect(parsed.header?.magic).toBe(BIN_MAGIC);
    expect(parsed.header?.width).toBe(width);
    expect(parsed.header?.height).toBe(height);
    expect(parsed.header?.totalBytes).toBe(BIN_HEADER_SIZE + rgba.length);
    expect(Array.from(parsed.rgbaData ?? [])).toEqual(Array.from(rgba));
  });

  it('encodes 336x480 header size word correctly', () => {
    const w = 336;
    const h = 480;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const buf = encodeRgbaToBin(rgba, w, h);
    const view = new DataView(buf);

    expect(view.getUint32(0, true)).toBe(256);
    expect(view.getUint32(4, true)).toBe(((w << 0) + (h << 16)) >>> 0);
    expect(buf.byteLength).toBe(8 + w * h * 4);
  });

  it('rejects malformed bins in parseBin', () => {
    // Too short
    expect(parseBin(new ArrayBuffer(4)).ok).toBe(false);

    // Wrong magic
    const badMagic = new ArrayBuffer(12);
    new DataView(badMagic).setUint32(0, 999, true);
    new DataView(badMagic).setUint32(4, (1 << 0) + (1 << 16), true);
    expect(parseBin(badMagic).ok).toBe(false);

    // Truncated pixels
    const truncated = new ArrayBuffer(10);
    new DataView(truncated).setUint32(0, 256, true);
    new DataView(truncated).setUint32(4, (1 << 0) + (1 << 16), true);
    expect(parseBin(truncated).ok).toBe(false);
  });

  it('replaces image extensions with .bin case-insensitively', () => {
    expect(replaceExtensionWithBin('photo.PNG')).toBe('photo.bin');
    expect(replaceExtensionWithBin('avatar.jpeg')).toBe('avatar.bin');
    expect(replaceExtensionWithBin('icon.BMP')).toBe('icon.bin');
    expect(replaceExtensionWithBin('banner.webp')).toBe('banner.bin');
    expect(replaceExtensionWithBin('noext')).toBe('noext.bin');
  });

  it('annotates hex dump roles accurately', () => {
    const rgba = new Uint8ClampedArray([255, 128, 64, 255]);
    const buf = encodeRgbaToBin(rgba, 1, 1);
    const items = formatHexDump(buf, 12);
    expect(items.map((x) => x.role)).toEqual([
      'magic',
      'magic',
      'magic',
      'magic',
      'size',
      'size',
      'size',
      'size',
      'b',
      'g',
      'r',
      'a',
    ]);
  });
});
