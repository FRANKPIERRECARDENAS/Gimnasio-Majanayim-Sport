import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Check, X, ZoomIn } from 'lucide-react';
import {
  clampCropOffset,
  computeSquareCropBounds,
  renderSquareCroppedDataUrl,
} from '../utils/imageCrop';

interface PhotoCropperModalProps {
  imageSrc: string | null;
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const FRAME_SIZE = 272;

export function PhotoCropperModal({
  imageSrc,
  onConfirm,
  onCancel,
}: PhotoCropperModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 1,
    h: 1,
  });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setReady(false);
  }, [imageSrc]);

  if (!imageSrc) return null;

  const bounds = computeSquareCropBounds(
    naturalSize.w,
    naturalSize.h,
    FRAME_SIZE,
    zoom,
  );

  const handleZoomChange = (nextZoom: number) => {
    const nextBounds = computeSquareCropBounds(
      naturalSize.w,
      naturalSize.h,
      FRAME_SIZE,
      nextZoom,
    );
    setZoom(nextZoom);
    setOffset((prev) => clampCropOffset(prev.x, prev.y, nextBounds));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    setOffset(
      clampCropOffset(
        dragStartRef.current.startX + dx,
        dragStartRef.current.startY + dy,
        bounds,
      ),
    );
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const handleConfirm = () => {
    if (!imgRef.current || !ready) return;
    const dataUrl = renderSquareCroppedDataUrl(
      imgRef.current,
      FRAME_SIZE,
      zoom,
      offset.x,
      offset.y,
    );
    onConfirm(dataUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
    >
      <div className="w-full max-w-sm bg-[#121212] border border-white/15 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="crop-modal-title" className="text-base font-display font-bold text-white">
              Recortar foto 1:1
            </h2>
            <p className="text-xs text-[#B3B3B3]">Arrastra y ajusta el encuadre</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar recorte"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1:1 Square Crop Frame */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: FRAME_SIZE, height: FRAME_SIZE }}
            className="relative overflow-hidden rounded-2xl bg-black border border-white/20 touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Vista previa de recorte"
              onLoad={(e) => {
                const target = e.currentTarget;
                setNaturalSize({
                  w: target.naturalWidth || 1,
                  h: target.naturalHeight || 1,
                });
                setReady(true);
              }}
              draggable={false}
              style={{
                width: `${bounds.dispW}px`,
                height: `${bounds.dispH}px`,
                transform: `translate(${FRAME_SIZE / 2 - bounds.dispW / 2 + offset.x}px, ${
                  FRAME_SIZE / 2 - bounds.dispH / 2 + offset.y
                }px)`,
              }}
              className="max-w-none pointer-events-none select-none"
            />
            {/* Circular Avatar Guide Overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none rounded-full border-2 border-[#FFD700]/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.52)]"
            />
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-3 px-1">
          <ZoomIn className="w-4 h-4 text-[#B3B3B3] shrink-0" aria-hidden="true" />
          <label htmlFor="crop-zoom" className="sr-only">
            Acercamiento
          </label>
          <input
            id="crop-zoom"
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="w-full accent-[#FF0000] cursor-pointer"
          />
          <span className="text-xs text-[#B3B3B3] tabular-nums w-9 text-right">
            {zoom.toFixed(1)}x
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] rounded-xl bg-[#1C1C1E] hover:bg-[#262629] text-sm font-semibold text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!ready}
            className="min-h-[46px] rounded-xl bg-[#FF0000] hover:bg-[#E60000] text-sm font-display font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Usar foto</span>
          </button>
        </div>
      </div>
    </div>
  );
}
