import { describe, expect, it } from 'vitest';
import { computeDrawRect } from './crop';
import { deduplicateNames } from './zipExport';

describe('crop geometry', () => {
  it('computes centered cover crop for landscape source into 336x480 target', () => {
    const rect = computeDrawRect(1000, 500, 336, 480, 'cover', 'middle-center');
    // Target ratio is 336/480 = 0.7 -> source cropped width = 500 * 0.7 = 350
    expect(rect.sw).toBeCloseTo(350);
    expect(rect.sh).toBeCloseTo(500);
    expect(rect.maxPanX).toBeCloseTo(650);
    expect(rect.sx).toBeCloseTo(325);
    expect(rect.sy).toBeCloseTo(0);
    expect(rect.dx).toBe(0);
    expect(rect.dy).toBe(0);
    expect(rect.dw).toBe(336);
    expect(rect.dh).toBe(480);
  });

  it('clamps custom drag offset in cover mode', () => {
    const rectLeft = computeDrawRect(
      1000,
      500,
      336,
      480,
      'cover',
      'middle-center',
      { x: -5, y: 0 },
      true
    );
    expect(rectLeft.sx).toBeCloseTo(0);

    const rectRight = computeDrawRect(
      1000,
      500,
      336,
      480,
      'cover',
      'middle-center',
      { x: 5, y: 0 },
      true
    );
    expect(rectRight.sx).toBeCloseTo(650);
  });

  it('computes contain layout with padding for wide source', () => {
    const rect = computeDrawRect(800, 400, 336, 480, 'contain', 'middle-center');
    expect(rect.dw).toBeCloseTo(336);
    expect(rect.dh).toBeCloseTo(168);
    expect(rect.dx).toBeCloseTo(0);
    expect(rect.dy).toBeCloseTo((480 - 168) / 2);
  });

  it('computes stretch layout filling entire target', () => {
    const rect = computeDrawRect(100, 200, 336, 480, 'stretch', 'top-left');
    expect(rect).toEqual({
      sx: 0,
      sy: 0,
      sw: 100,
      sh: 200,
      dx: 0,
      dy: 0,
      dw: 336,
      dh: 480,
      maxPanX: 0,
      maxPanY: 0,
    });
  });

  it('deduplicates ZIP entry names case-insensitively', () => {
    expect(deduplicateNames(['a.bin', 'A.bin', 'a.bin', 'b.bin'])).toEqual([
      'a.bin',
      'A_1.bin',
      'a_2.bin',
      'b.bin',
    ]);
  });
});
