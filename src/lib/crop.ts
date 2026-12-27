import type { Anchor9, ConversionConfig, CropOffset, DrawRectResult, FitMode } from './types';

export function anchorToNormalized(anchor: Anchor9): { ax: number; ay: number } {
  const xMap = { left: 0, center: 0.5, right: 1 } as const;
  const yMap = { top: 0, middle: 0.5, bottom: 1 } as const;
  const [yPart, xPart] = anchor.split('-') as [
    keyof typeof yMap,
    keyof typeof xMap,
  ];
  return { ax: xMap[xPart], ay: yMap[yPart] };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function resolveTargetSize(
  srcWidth: number,
  srcHeight: number,
  config: ConversionConfig
): { width: number; height: number } {
  if (config.mode === 'original') {
    return { width: srcWidth, height: srcHeight };
  }
  if (config.mode === 'preset-336x480') {
    return {
      width: config.width === 480 && config.height === 336 ? 480 : 336,
      height: config.width === 480 && config.height === 336 ? 336 : 480,
    };
  }
  return {
    width: Math.max(1, Math.min(65535, Math.round(config.width || srcWidth))),
    height: Math.max(1, Math.min(65535, Math.round(config.height || srcHeight))),
  };
}

/**
 * Pure geometry calculator for cover, contain, and stretch fitting modes.
 */
export function computeDrawRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  fitMode: FitMode,
  anchor: Anchor9,
  offset: CropOffset = { x: 0, y: 0 },
  useCustomOffset = false
): DrawRectResult {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    return { sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: dstW, dh: dstH, maxPanX: 0, maxPanY: 0 };
  }

  if (fitMode === 'stretch') {
    return {
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx: 0,
      dy: 0,
      dw: dstW,
      dh: dstH,
      maxPanX: 0,
      maxPanY: 0,
    };
  }

  const { ax, ay } = anchorToNormalized(anchor);
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  if (fitMode === 'contain') {
    let dw = dstW;
    let dh = dstH;
    if (srcRatio > dstRatio) {
      dw = dstW;
      dh = dstW / srcRatio;
    } else {
      dh = dstH;
      dw = dstH * srcRatio;
    }
    const dx = (dstW - dw) * ax;
    const dy = (dstH - dh) * ay;
    return {
      sx: 0,
      sy: 0,
      sw: srcW,
      sh: srcH,
      dx,
      dy,
      dw,
      dh,
      maxPanX: 0,
      maxPanY: 0,
    };
  }

  // fitMode === 'cover'
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > dstRatio) {
    // Source is wider than target -> crop left/right
    sw = srcH * dstRatio;
    sh = srcH;
  } else {
    // Source is taller than target -> crop top/bottom
    sw = srcW;
    sh = srcW / dstRatio;
  }

  const maxPanX = Math.max(0, srcW - sw);
  const maxPanY = Math.max(0, srcH - sh);

  // If user dragged manually, use offset in [-1, 1] mapped across [0, maxPan].
  // Otherwise, align using the 9-point anchor.
  const normX = useCustomOffset ? clamp((offset.x + 1) / 2, 0, 1) : ax;
  const normY = useCustomOffset ? clamp((offset.y + 1) / 2, 0, 1) : ay;

  const sx = maxPanX * normX;
  const sy = maxPanY * normY;

  return {
    sx,
    sy,
    sw,
    sh,
    dx: 0,
    dy: 0,
    dw: dstW,
    dh: dstH,
    maxPanX,
    maxPanY,
  };
}

/**
 * Converts a 9-point anchor into normalized [-1, 1] offset coordinates so drag
 * interactions can start smoothly from the currently selected anchor.
 */
export function anchorToOffset(anchor: Anchor9): CropOffset {
  const { ax, ay } = anchorToNormalized(anchor);
  return {
    x: ax * 2 - 1,
    y: ay * 2 - 1,
  };
}

/**
 * Renders an image into an offscreen Canvas according to conversion config and
 * returns the canvas + its RGBA ImageData ready for BGRA encoding.
 */
export function renderImageToCanvas(
  img: HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  config: ConversionConfig,
  cropOffset: CropOffset,
  hasCustomOffset: boolean
): { canvas: HTMLCanvasElement; imageData: ImageData; targetWidth: number; targetHeight: number } {
  const { width: targetWidth, height: targetHeight } = resolveTargetSize(
    srcWidth,
    srcHeight,
    config
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('无法创建 Canvas 2D 上下文');
  }

  ctx.clearRect(0, 0, targetWidth, targetHeight);

  if (
    config.mode !== 'original' &&
    config.fitMode === 'contain' &&
    config.padColor !== 'transparent'
  ) {
    ctx.fillStyle = config.padColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (config.mode === 'original') {
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  } else {
    const rect = computeDrawRect(
      srcWidth,
      srcHeight,
      targetWidth,
      targetHeight,
      config.fitMode,
      config.anchor,
      cropOffset,
      hasCustomOffset
    );
    ctx.drawImage(
      img,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      rect.dx,
      rect.dy,
      rect.dw,
      rect.dh
    );
  }

  const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  return { canvas, imageData, targetWidth, targetHeight };
}
