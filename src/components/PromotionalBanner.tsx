import React from 'react';
import { OlivaLogo } from './OlivaLogo';
import FloatingGallery, { GalleryImage } from './originkit/ui/floating-gallery';

const OUR_PLACE_IMAGES: GalleryImage[] = [
  {
    src: 'https://www.olivacafe.fun/assets/image_1785976615790-BE8JtKVM.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785976654650-BdueZKtj.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785976838797-6j1MU-Eg.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785976877956-uI_RDbnt.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785976952250-DSawMeWQ.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785977020610-BJ4CwhBf.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785977214305-B4co_YAC.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785977268687-BSXnddd0.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785977311760-BdloR_iC.webp',
  },
  {
    src: 'https://www.olivacafe.fun/assets/image_1785977350211-D6x_MFgX.webp',
  },
];

interface PromotionalBannerProps {
  onAddToCart?: (item: any) => void;
  onSelectProduct?: (item: any) => void;
}

export const PromotionalBanner: React.FC<PromotionalBannerProps> = () => {
  return (
    <section
      id="our-place-section"
      className="w-full bg-[#141E10] py-14 sm:py-24 px-3 sm:px-8 md:px-12 overflow-hidden relative"
    >
      {/* Background ambient lighting */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#596B3D]/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto flex flex-col items-center">
        
        {/* Header: White "OUR" + Logo over giant "PLACE" */}
        <div className="relative mb-6 sm:mb-12 text-center select-none z-10">
          <div className="flex items-center justify-center gap-2.5 sm:gap-4 mb-1">
            <span
              id="our-place-subheading"
              className="font-geo text-2xl xs:text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tighter uppercase leading-none drop-shadow-xs"
            >
              OUR
            </span>
            <OlivaLogo 
              size="lg" 
              className="h-8 xs:h-9 sm:h-11 md:h-12 w-auto object-contain brightness-0 invert drop-shadow-xs" 
            />
          </div>

          <h2
            id="our-place-title"
            className="font-geo text-5xl xs:text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black text-[#D4AF37] tracking-tighter uppercase leading-none"
          >
            PLACE
          </h2>
        </div>

        {/* 3D Floating Gallery Container */}
        <div 
          className="w-full h-[470px] xs:h-[520px] sm:h-[640px] md:h-[720px] lg:h-[780px] rounded-3xl overflow-hidden relative border border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.8)] bg-[#0A1007]"
          style={{ isolation: 'isolate', touchAction: 'pan-y' }}
        >
          <FloatingGallery
            images={OUR_PLACE_IMAGES}
            background="transparent"
            cardWidth={240}
            cardHeight={320}
            rounded={20}
            speed={30}
            reach={240}
            zoomScale={1.4}
          />
        </div>

      </div>
    </section>
  );
};


