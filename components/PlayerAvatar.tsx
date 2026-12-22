'use client';

import type { AvatarConfig } from '@/src/db/schema';

interface PlayerAvatarProps {
  config: AvatarConfig;
  size?: number;
  className?: string;
}

export function PlayerAvatar({ config, size = 48, className = '' }: PlayerAvatarProps) {
  const { face, color, accentColor, accessory } = config;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="Player avatar"
      className={`shrink-0 ${className}`}
    >
      {/* Background badge */}
      <circle cx="32" cy="32" r="30" fill={accentColor} />
      <circle cx="32" cy="36" r="19" fill={color} />

      {/* Ears */}
      <circle cx="13" cy="36" r="4" fill={color} />
      <circle cx="51" cy="36" r="4" fill={color} />

      {/* Face inner subtle highlight */}
      <ellipse cx="32" cy="38" rx="14" ry="12" fill="#FFFFFF" fillOpacity="0.16" />

      {/* Eyes */}
      {face === 'cool' && (
        <>
          <rect x="20" y="30" width="10" height="6" rx="2" fill="#0F172A" />
          <rect x="34" y="30" width="10" height="6" rx="2" fill="#0F172A" />
          <line x1="30" y1="33" x2="34" y2="33" stroke="#0F172A" strokeWidth="2.2" />
        </>
      )}
      {face === 'wink' && (
        <>
          <circle cx="25" cy="33" r="2.7" fill="#FFFFFF" />
          <circle cx="25.6" cy="33" r="1.4" fill="#0F172A" />
          <path d="M36 33.5C37.5 31.2 40.5 31.2 42 33.5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {face === 'star' && (
        <>
          <circle cx="25" cy="33" r="3.4" fill="#FDE047" />
          <circle cx="39" cy="33" r="3.4" fill="#FDE047" />
        </>
      )}
      {face === 'calm' && (
        <>
          <path d="M22 33.5C23.5 35 26.5 35 28 33.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 33.5C37.5 35 40.5 35 42 33.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {(face === 'smile' || face === 'excited' || face === 'smart' || face === 'cheer') && (
        <>
          <circle cx="25" cy="33" r="2.8" fill="#FFFFFF" />
          <circle cx="25.5" cy="33" r="1.4" fill="#0F172A" />
          <circle cx="39" cy="33" r="2.8" fill="#FFFFFF" />
          <circle cx="39.5" cy="33" r="1.4" fill="#0F172A" />
        </>
      )}

      {/* Mouth */}
      {face === 'excited' || face === 'cheer' ? (
        <path d="M25 41C27 46 37 46 39 41H25Z" fill="#FFFFFF" />
      ) : face === 'smart' ? (
        <line x1="27" y1="42" x2="37" y2="41.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <path d="M26 41C28.5 44.5 35.5 44.5 38 41" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {/* Accessories */}
      {accessory === 'crown' && (
        <path d="M20 20L24 11L32 17L40 11L44 20H20Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" strokeLinejoin="round" />
      )}
      {accessory === 'headphones' && (
        <>
          <path d="M13 34C13 21 51 21 51 34" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
          <rect x="8.5" y="30" width="6.5" height="12" rx="3" fill="#0F172A" />
          <rect x="49" y="30" width="6.5" height="12" rx="3" fill="#0F172A" />
        </>
      )}
      {accessory === 'glasses' && (
        <>
          <circle cx="25" cy="33" r="5.5" stroke="#0F172A" strokeWidth="2.2" />
          <circle cx="39" cy="33" r="5.5" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="30.5" y1="33" x2="33.5" y2="33" stroke="#0F172A" strokeWidth="2.2" />
        </>
      )}
      {accessory === 'hat' && (
        <>
          <path d="M17 24C17 15 47 15 47 24H17Z" fill="#0F172A" />
          <rect x="14" y="23" width="38" height="4" rx="2" fill="#1E293B" />
        </>
      )}
      {accessory === 'visor' && (
        <path d="M17 26H47L44 31H20L17 26Z" fill="#38BDF8" fillOpacity="0.88" stroke="#0284C7" strokeWidth="1.4" />
      )}
      {accessory === 'tilak' && (
        <>
          <path d="M32 23V28" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="26.5" r="2" fill="#DC2626" />
        </>
      )}
      {accessory === 'bow' && (
        <g transform="translate(22 14)">
          <path d="M0 4L9 0V8L0 4Z" fill="#F43F5E" />
          <path d="M20 4L11 0V8L20 4Z" fill="#F43F5E" />
          <circle cx="10" cy="4" r="2.8" fill="#FFE4E6" />
        </g>
      )}
    </svg>
  );
}
