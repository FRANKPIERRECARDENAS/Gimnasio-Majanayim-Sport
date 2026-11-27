export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface CropBounds {
  dispW: number;
  dispH: number;
  maxOffsetX: number;
  maxOffsetY: number;
  scale: number;
}

export function computeSquareCropBounds(
  naturalWidth: number,
  naturalHeight: number,
  frameSize: number,
  zoom: number,
): CropBounds {
  const safeW = Math.max(1, naturalWidth);
  const safeH = Math.max(1, naturalHeight);
  const safeZoom = Math.max(1, zoom);
  const baseScale = Math.max(frameSize / safeW, frameSize / safeH);
  const scale = baseScale * safeZoom;
  const dispW = safeW * scale;
  const dispH = safeH * scale;

  return {
    dispW,
    dispH,
    maxOffsetX: Math.max(0, (dispW - frameSize) / 2),
    maxOffsetY: Math.max(0, (dispH - frameSize) / 2),
    scale,
  };
}

export function clampCropOffset(
  offsetX: number,
  offsetY: number,
  bounds: CropBounds,
): { x: number; y: number } {
  const x = Math.min(bounds.maxOffsetX, Math.max(-bounds.maxOffsetX, offsetX));
  const y = Math.min(bounds.maxOffsetY, Math.max(-bounds.maxOffsetY, offsetY));
  return {
    x: x === 0 ? 0 : x,
    y: y === 0 ? 0 : y,
  };
}

export function computeSourceCropRect(
  naturalWidth: number,
  naturalHeight: number,
  frameSize: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): CropRect {
  const bounds = computeSquareCropBounds(naturalWidth, naturalHeight, frameSize, zoom);
  const clamped = clampCropOffset(offsetX, offsetY, bounds);

  const imgLeft = frameSize / 2 - bounds.dispW / 2 + clamped.x;
  const imgTop = frameSize / 2 - bounds.dispH / 2 + clamped.y;

  const sx = Math.max(0, (0 - imgLeft) / bounds.scale);
  const sy = Math.max(0, (0 - imgTop) / bounds.scale);
  const sw = Math.min(naturalWidth - sx, frameSize / bounds.scale);
  const sh = Math.min(naturalHeight - sy, frameSize / bounds.scale);

  return { sx, sy, sw, sh };
}

export function renderSquareCroppedDataUrl(
  img: HTMLImageElement,
  frameSize: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  maxChars: number = 45000,
): string {
  const rect = computeSourceCropRect(
    img.naturalWidth,
    img.naturalHeight,
    frameSize,
    zoom,
    offsetX,
    offsetY,
  );

  const sizes = [180, 144, 120];
  const qualities = [0.8, 0.68, 0.54];

  for (const outSize of sizes) {
    const canvas = document.createElement('canvas');
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, outSize, outSize);
    ctx.drawImage(
      img,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      0,
      0,
      outSize,
      outSize,
    );

    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= maxChars) {
        return dataUrl;
      }
    }
  }

  const fallback = document.createElement('canvas');
  fallback.width = 96;
  fallback.height = 96;
  const ctx = fallback.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, 96, 96);
  }
  return fallback.toDataURL('image/jpeg', 0.5);
}
