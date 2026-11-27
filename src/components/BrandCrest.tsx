import { useState } from 'react';
import { BRAND_ASSETS } from '../data/seedData';

interface BrandCrestProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  animated?: boolean;
}

export function BrandCrest({
  size = 'md',
  showWordmark = true,
  animated = false,
}: BrandCrestProps) {
  const [imgError, setImgError] = useState(false);

  const dimension =
    size === 'xl'
      ? 'w-28 h-28'
      : size === 'lg'
        ? 'w-20 h-20'
        : size === 'md'
          ? 'w-12 h-12'
          : size === 'sm'
            ? 'w-10 h-10'
            : 'w-6 h-6';

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`${dimension} flex items-center justify-center shrink-0 ${
          animated ? 'animate-crest-zoom' : ''
        }`}
      >
        {!imgError ? (
          <img
            src={BRAND_ASSETS.goldCrest}
            alt="Emblema Majanayim Sport"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain select-none [filter:drop-shadow(0_3px_10px_rgba(0,0,0,0.85))_drop-shadow(0_0_10px_rgba(255,215,0,0.18))_contrast(1.04)_saturate(1.05)]"
          />
        ) : (
          <svg
            viewBox="0 0 48 48"
            className="w-3/4 h-3/4 text-[#FFD700]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 17L19 10L24 15L29 10L34 17H14Z"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M16 38C16 29 20 22 28 20L34 25L30 29L25 27C23 30 23 34 24 38H16Z"
              fill="currentColor"
            />
          </svg>
        )}
      </div>
      {showWordmark && (
        <div className="leading-none">
          <span className="font-display font-extrabold tracking-tight text-white text-base sm:text-lg whitespace-nowrap block">
            MAJANAYIM
          </span>
          <span className="font-display font-bold tracking-[0.22em] text-[#FFD700] text-[10px] whitespace-nowrap block mt-0.5">
            SPORT
          </span>
        </div>
      )}
    </div>
  );
}

interface BrandLoaderProps {
  label?: string;
  fullscreen?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export function BrandLoader({
  label = 'Cargando...',
  fullscreen = false,
  size = 'xl',
}: BrandLoaderProps) {
  if (fullscreen) {
    return (
      <div
        className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-4 p-6"
        role="status"
        aria-live="polite"
      >
        <BrandCrest size={size} showWordmark={false} animated />
        {label && (
          <p className="text-xs font-medium tracking-wide text-[#B3B3B3]">{label}</p>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2.5 text-xs text-[#B3B3B3]"
      role="status"
      aria-live="polite"
    >
      <BrandCrest size={size} showWordmark={false} animated />
      {label && <span>{label}</span>}
    </div>
  );
}
