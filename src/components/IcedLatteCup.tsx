import React from 'react';

interface IcedLatteCupProps {
  className?: string;
  isChill?: boolean;
}

export const IcedLatteCup: React.FC<IcedLatteCupProps> = ({ className = '', isChill = true }) => {
  return (
    <div className={`relative flex items-center justify-center select-none pointer-events-none ${className}`}>
      {/* Soft Contact Shadow on Tray Floor */}
      <div 
        aria-hidden="true"
        className="absolute bottom-0 w-[58%] h-3 rounded-full bg-[#5A2B14]/25 blur-[3.5px] transform translate-y-1" 
      />

      {/* Realistic Photographic Takeaway Iced Latte Cup with Clear Lid & Black Straw */}
      <picture className="relative z-10 w-full h-full flex items-end justify-center">
        <source srcSet="/images/chill-iced-latte-cup-clean.webp?v=3" type="image/webp" />
        <img
          src="/images/chill-iced-latte-cup-clean.png?v=3"
          alt="Iced latte takeaway cup with lid, straw, coffee swirl and cold milk"
          loading="eager"
          decoding="async"
          width="531"
          height="1039"
          className="w-auto h-full max-h-full object-contain filter drop-shadow-[0_8px_16px_rgba(50,22,10,0.22)]"
        />
      </picture>
    </div>
  );
};
