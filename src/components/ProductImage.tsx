import React, { useState, useEffect } from 'react';
import { CoffeeItem } from '../types';

interface ProductImageProps {
  item: CoffeeItem;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ProductImage: React.FC<ProductImageProps> = ({
  item,
  className = '',
  size = 'md',
}) => {
  const [imageError, setImageError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const containerSizes = {
    sm: 'w-24 h-24 sm:w-28 sm:h-28',
    md: 'w-36 h-36 sm:w-40 sm:h-40',
    lg: 'w-48 h-48 sm:w-56 sm:h-56',
  };

  // If item has a custom image and it hasn't failed to load
  const [currentSrc, setCurrentSrc] = useState(item.image || '');

  // Keep currentSrc in sync whenever item.image changes (e.g., edited in Admin)
  useEffect(() => {
    setCurrentSrc(item.image || '');
    setImageError(false);
  }, [item.image]);

  // Local shisha image fallback map (using optimized WebP derivatives)
  const localShishaMap: Record<string, string> = {
    'shisha-lemon-mint': '/images/shisha/lemon-mint-320w.webp',
    'shisha-double-apple': '/images/shisha/double-apple-320w.webp',
    'shisha-grape-mint': '/images/shisha/grape-mint-320w.webp',
    'shisha-tanbak': '/images/shisha/tanbak-320w.webp',
    'shisha-love-66': '/images/shisha/grape-mint-320w.webp',
  };

  const effectiveSrc = currentSrc || (item.category === 'Shisha' ? localShishaMap[item.id] : undefined);

  if (effectiveSrc && !imageError) {
    const pixelDimension = size === 'sm' ? 112 : size === 'md' ? 160 : 224;

    return (
      <div className={`relative flex items-center justify-center ${containerSizes[size]} ${className}`}>
        {/* Instant lightweight SVG placeholder while image loads */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center animate-pulse opacity-50">
            <div className="w-16 h-24 bg-[#3B2219]/10 rounded-b-2xl rounded-t-sm" />
          </div>
        )}
        <img
          src={effectiveSrc}
          width={pixelDimension}
          height={pixelDimension}
          alt={item.name}
          className={`w-full h-full object-contain rounded-2xl filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.22)] transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            // Try local fallback if online link failed
            if (localShishaMap[item.id] && currentSrc !== localShishaMap[item.id]) {
              setCurrentSrc(localShishaMap[item.id]);
            } else {
              setImageError(true);
            }
          }}
        />
      </div>
    );
  }

  // Instant vector drink presentation fallback (0 KB network request needed!)
  return (
    <div className={`relative flex flex-col items-center justify-end pb-1.5 ${className}`}>
      {/* Floating Ice Cubes */}
      <div className="absolute top-1 z-20 flex items-center justify-center gap-1">
        <div className="w-3.5 h-3.5 bg-white/90 rounded-xs transform rotate-12 shadow-xs border border-white/80 backdrop-blur-xs" />
        <div className="w-4 h-4 bg-white/95 rounded-xs transform -rotate-8 shadow-xs border border-white/90 backdrop-blur-xs -mt-1" />
        <div className="w-3 h-3 bg-white/85 rounded-xs transform rotate-45 shadow-xs border border-white/70 backdrop-blur-xs" />
      </div>

      {/* Straw for cold drinks */}
      {(item.temperature === 'Iced' || item.temperature === 'Frozen') && (
        <div className="absolute top-0 right-4 sm:right-5 w-2 h-20 bg-[#1A1A1A] rounded-full transform rotate-12 z-30 shadow-md border-t border-white/50" />
      )}

      {/* Cup Body */}
      <div
        className={`w-22 sm:w-26 h-28 sm:h-32 rounded-b-2xl rounded-t-sm relative overflow-hidden flex flex-col justify-between border-x border-b border-[#3B2219]/15 shadow-xl ${
          item.gradient ? `bg-gradient-to-b ${item.gradient}` : ''
        }`}
        style={
          !item.gradient
            ? {
                background: item.id.includes('cold-brew')
                  ? 'linear-gradient(180deg, #2b170c 0%, #170b05 100%)'
                  : item.id.includes('pistachio')
                  ? 'linear-gradient(180deg, #d2e8b8 0%, #9fc078 40%, #527530 100%)'
                  : item.id.includes('vanilla')
                  ? 'linear-gradient(180deg, #fffbf2 0%, #f7e1b5 45%, #cfa05d 100%)'
                  : item.category === 'Desserts'
                  ? 'linear-gradient(180deg, #FDF6EC 0%, #DFB180 40%, #593112 100%)'
                  : item.category === 'Shisha'
                  ? 'linear-gradient(180deg, #DDD6FE 0%, #8B5CF6 50%, #4C1D95 100%)'
                  : item.category === 'Sandwiches'
                  ? 'linear-gradient(180deg, #FED7AA 0%, #EA580C 50%, #7C2D12 100%)'
                  : item.category === 'Yogurt'
                  ? 'linear-gradient(180deg, #FFF1F2 0%, #FB7185 50%, #E11D48 100%)'
                  : 'linear-gradient(180deg, #f5eee6 0%, #c9a584 40%, #522d17 100%)',
              }
            : undefined
        }
      >
        <div className="absolute top-0 left-2 w-1.5 h-full bg-gradient-to-b from-white/40 via-white/10 to-transparent pointer-events-none rounded-full" />
        <div className="absolute top-0 right-2 w-0.5 h-full bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />

        <div className="w-full flex justify-center mt-3.5 z-10">
          <div className="w-6 h-6 rounded-full border border-white/70 bg-black/15 backdrop-blur-2xs flex items-center justify-center shadow-xs">
            <span className="font-geo font-black text-[6px] text-white tracking-widest">O</span>
          </div>
        </div>

        <div className="w-full h-4 bg-black/25 rounded-b-xl" />
      </div>

      <div className="w-18 h-2.5 bg-black/30 blur-md rounded-full mt-2" />
    </div>
  );
};
