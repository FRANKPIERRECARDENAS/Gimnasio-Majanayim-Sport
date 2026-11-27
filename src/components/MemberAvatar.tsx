import { useState } from 'react';

interface MemberAvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  goldRing?: boolean;
}

export function MemberAvatar({
  src,
  name,
  size = 'md',
  goldRing = false,
}: MemberAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = (name.trim()[0] || 'M').toUpperCase();

  const sizeClasses =
    size === 'xl'
      ? 'w-20 h-20 text-2xl'
      : size === 'lg'
        ? 'w-14 h-14 text-lg'
        : size === 'sm'
          ? 'w-9 h-9 text-xs'
          : 'w-12 h-12 text-base';

  const ringClass = goldRing ? 'border-2 border-[#FFD700]' : 'border border-white/15';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClasses} ${ringClass} rounded-full bg-[#1C1C1E] text-white font-display font-bold flex items-center justify-center shrink-0 select-none`}
        aria-label={name}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClasses} ${ringClass} rounded-full object-cover bg-[#1C1C1E] shrink-0`}
    />
  );
}
