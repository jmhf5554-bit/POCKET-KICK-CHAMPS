import React from 'react';
import { Club } from '../types/game';

interface ClubCrestProps {
  club: Pick<Club, 'primaryColor' | 'secondaryColor' | 'pattern' | 'shortName'>;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({
  club,
  size = 40,
  className = '',
}) => {
  const clipId = React.useId().replace(/:/g, '');
  const { primaryColor, secondaryColor, pattern, shortName } = club;

  const isLightPrimary =
    primaryColor.toUpperCase() === '#F8FAFC' || primaryColor.toUpperCase() === '#EAB308';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 52"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M6 6 C6 4 8 3 24 3 C40 3 42 4 42 6 L42 25 C42 38 24 49 24 49 C24 49 6 38 6 25 Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="48" height="52" fill={primaryColor} />

        {pattern === 'stripes' && (
          <>
            <rect x="11" y="0" width="7" height="52" fill={secondaryColor} />
            <rect x="24" y="0" width="7" height="52" fill={secondaryColor} />
            <rect x="37" y="0" width="7" height="52" fill={secondaryColor} />
          </>
        )}

        {pattern === 'halves' && (
          <rect x="24" y="0" width="24" height="52" fill={secondaryColor} />
        )}

        {pattern === 'hoops' && (
          <>
            <rect x="0" y="10" width="48" height="8" fill={secondaryColor} />
            <rect x="0" y="25" width="48" height="8" fill={secondaryColor} />
            <rect x="0" y="40" width="48" height="8" fill={secondaryColor} />
          </>
        )}

        {pattern === 'sash' && (
          <polygon points="0,38 38,0 48,0 48,12 12,48 0,48" fill={secondaryColor} />
        )}

        {pattern === 'solid' && (
          <circle cx="24" cy="24" r="11" fill={secondaryColor} opacity="0.22" />
        )}

        {/* Center banner for initials */}
        <rect x="6" y="18" width="36" height="14" fill="#0B1117" opacity="0.82" />
      </g>

      <path
        d="M6 6 C6 4 8 3 24 3 C40 3 42 4 42 6 L42 25 C42 38 24 49 24 49 C24 49 6 38 6 25 Z"
        fill="none"
        stroke={isLightPrimary ? '#CBD5E1' : 'rgba(255,255,255,0.45)'}
        strokeWidth="2.5"
      />

      <text
        x="24"
        y="28.5"
        textAnchor="middle"
        fill="#F8FAFC"
        fontSize="10"
        fontWeight="800"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.8"
      >
        {shortName}
      </text>
    </svg>
  );
};
