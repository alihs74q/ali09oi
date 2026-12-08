import React, { useState } from 'react';

// Exact vector rendition matching the uploaded green Oliva logo (Vivid Green Bean + Cup + Steam on Left, 'O L I V A' serif on Right)
export const OLIVA_GREEN_LOGO_DATA_URL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 260" width="100%" height="100%"><g id="bean-emblem" transform="translate(20, 10) scale(0.78)"><path d="M 150 8 C 62 8 8 72 8 154 C 8 236 62 300 150 300 C 238 300 292 236 292 154 C 292 72 238 8 150 8 Z M 150 28 C 224 28 272 82 272 154 C 272 226 224 280 150 280 C 76 280 28 226 28 154 C 28 82 76 28 150 28 Z" fill="%231E8229"/><path d="M 28 154 C 28 98 56 46 94 32 C 66 54 48 100 48 154 C 48 208 66 254 94 276 C 56 262 28 210 28 154 Z" fill="%231E8229"/><path d="M 272 154 C 272 98 250 48 218 32 C 242 54 256 98 256 154 C 256 166 254 178 250 188 C 263 179 272 167 272 154 Z" fill="%231E8229"/><path d="M 96 172 C 96 172 100 230 150 236 C 200 230 204 172 204 172 Z" fill="%231E8229"/><ellipse cx="150" cy="172" rx="54" ry="13" fill="%231E8229"/><ellipse cx="150" cy="171" rx="46" ry="9" fill="%23FAF7F2"/><path d="M 202 178 C 222 178 234 190 233 206 C 232 222 216 230 200 230" stroke="%231E8229" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M 150 162 C 138 136 128 112 144 85 C 158 58 157 44 146 20" stroke="%231E8229" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g><g transform="translate(275, 20)"><text x="10" y="142" font-family="'Playfair Display', 'Cinzel', 'Bodoni MT', 'Didot', serif" font-size="105" font-weight="700" letter-spacing="14" fill="%231E8229">O</text><text x="105" y="142" font-family="'Playfair Display', 'Cinzel', 'Bodoni MT', 'Didot', serif" font-size="105" font-weight="700" letter-spacing="14" fill="%231E8229">L</text><text x="190" y="142" font-family="'Playfair Display', 'Cinzel', 'Bodoni MT', 'Didot', serif" font-size="105" font-weight="700" letter-spacing="14" fill="%231E8229">I</text><text x="240" y="142" font-family="'Playfair Display', 'Cinzel', 'Bodoni MT', 'Didot', serif" font-size="105" font-weight="700" letter-spacing="14" fill="%231E8229">V</text><g transform="translate(335, 48)"><path d="M 34 0 L 48 0 L 10 95 L -4 95 Z" fill="%231E8229"/><path d="M 34 0 L 44 0 L 74 95 L 64 95 Z" fill="%231E8229"/></g><path d="M 345 155 C 340 162 335 170 342 178 C 348 184 358 172 355 160 C 352 150 347 165 352 175 C 356 182 365 174 362 165 C 359 156 364 168 368 180" stroke="%231E8229" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.9"/></g></svg>`;

export interface OlivaLogoProps {
  className?: string;
  variant?: 'full' | 'mark' | 'horizontal' | 'white';
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: string;
  textColor?: string;
}

export const OlivaLogo: React.FC<OlivaLogoProps> = ({
  className = '',
  src,
  alt = 'Oliva Coffee',
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'h-7 sm:h-8.5 w-auto min-w-0 max-w-[95px] sm:max-w-[140px]',
    md: 'h-8 sm:h-12 w-auto min-w-0 max-w-[115px] sm:max-w-[190px]',
    lg: 'h-11 sm:h-16 w-auto min-w-0 max-w-[150px] sm:max-w-[260px]',
    xl: 'h-16 sm:h-22 w-auto min-w-0 max-w-[200px] sm:max-w-[360px]',
  }[size];

  // Prioritize the optimized logo (19 KB WebP) over the huge 958 KB uncompressed master
  const candidates = src
    ? [src]
    : [
        '/logo-optimized.webp',
        '/logo-optimized.png',
        '/oliva-logo.svg',
        '/logo.png',
      ];

  const [candidateIndex, setCandidateIndex] = useState<number>(0);
  const currentPath = candidates[candidateIndex] || '/oliva-logo.svg';

  return (
    <img
      src={currentPath}
      alt={alt}
      width={size === 'sm' ? 140 : size === 'md' ? 190 : size === 'lg' ? 260 : 360}
      height={size === 'sm' ? 42 : size === 'md' ? 57 : size === 'lg' ? 78 : 108}
      className={`object-contain transition-transform duration-200 select-none ${sizeClasses} ${className}`}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (candidateIndex + 1 < candidates.length) {
          setCandidateIndex(candidateIndex + 1);
        }
      }}
    />
  );
};
