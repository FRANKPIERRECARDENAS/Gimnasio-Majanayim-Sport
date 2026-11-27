import { useState } from 'react';
import { BRAND_ASSETS } from '../data/seedData';

interface BrandCrestProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function BrandCrest({ size = 'md', showWordmark = true }: BrandCrestProps) {
  const [imgError, setImgError] = useState(false);

  const dimension =
    size === 'lg' ? 'w-16 h-16' : size === 'md' ? 'w-10 h-10' : 'w-8 h-8';

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`${dimension} rounded-full overflow-hidden border border-[#FFD700]/40 bg-[#121212] flex items-center justify-center shrink-0`}
      >
        {!imgError ? (
          <img
            src={BRAND_ASSETS.goldCrest}
            alt="Emblema Majanayim Sport"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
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
