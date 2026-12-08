import React from 'react';
import { motion } from 'motion/react';
import { useProducts, DEFAULT_HERO_BG_IMAGE } from '../context/ProductContext';
import { useChillMood } from '../context/ChillMoodContext';
import { ChevronDown, Sparkles } from 'lucide-react';
import { OlivaLogo } from './OlivaLogo';
import { ChillMoodToggle } from './ChillMoodToggle';

export const HeroSection: React.FC = () => {
  const { heroBgImage } = useProducts();
  const { isChill } = useChillMood();
  const currentHeroImage = (!heroBgImage || heroBgImage === '/hero-image.png') 
    ? DEFAULT_HERO_BG_IMAGE 
    : heroBgImage;

  const handleScrollToMenu = () => {
    const menuEl = document.getElementById('menu-section');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="hero-section"
      className="relative min-h-[90vh] md:min-h-screen w-full flex flex-col justify-between items-center overflow-hidden pt-20 sm:pt-24 pb-8 sm:pb-12 bg-[#D1B192] select-none"
      aria-label="Oliva Court-Side Coffee Hero"
    >
      {/* 1. Permanent Built-In Court-Side Drink Background Scene (Compressed High-Res) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <picture className="w-full h-full block">
          {currentHeroImage.includes('/hero-image') ? (
            <>
              {/* AVIF responsive variants for cutting-edge browsers (Chrome/Firefox/Safari 16+) */}
              <source
                type="image/avif"
                srcSet="/hero-image-640w.avif 640w, /hero-image-960w.avif 960w, /hero-image-1280w.avif 1280w, /hero-image-1600w.avif 1600w"
                sizes="100vw"
              />
              {/* WebP responsive variants for high-performance universal support */}
              <source
                type="image/webp"
                srcSet="/hero-image-640w.webp 640w, /hero-image-960w.webp 960w, /hero-image-1280w.webp 1280w, /hero-image-1600w.webp 1600w"
                sizes="100vw"
              />
              {/* Progressive JPEG responsive fallback */}
              <source
                type="image/jpeg"
                srcSet="/hero-image-640w.jpg 640w, /hero-image-960w.jpg 960w, /hero-image-1280w.jpg 1280w, /hero-image-1600w.jpg 1600w"
                sizes="100vw"
              />
            </>
          ) : null}
          <img
            src="/hero-image-1280w.webp"
            srcSet={
              currentHeroImage.includes('/hero-image')
                ? '/hero-image-640w.webp 640w, /hero-image-960w.webp 960w, /hero-image-1280w.webp 1280w, /hero-image-1600w.webp 1600w'
                : undefined
            }
            sizes="100vw"
            width="1600"
            height="893"
            alt="Oliva Signature Court-Side Coffee"
            className="w-full h-full object-cover object-center transform scale-100"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.src.includes('hero-image.jpg')) {
                target.src = '/hero-image.jpg';
              } else if (!target.src.includes('Untitled')) {
                target.src = '/Untitled design (7).png';
              }
            }}
          />
        </picture>

        {/* Cinematic Soft Vignettes for contrast & text readability */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(180deg, rgba(30,15,10,0.22) 0%, rgba(30,15,10,0.05) 25%, rgba(30,15,10,0.05) 75%, rgba(30,15,10,0.35) 100%)',
          }}
        />

        {/* Gentle Chill Mood Warm Ambient Atmosphere Overlay */}
        <motion.div
          initial={false}
          animate={{ opacity: isChill ? 0.38 : 0 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0 pointer-events-none z-[1]"
          style={{
            background: 'radial-gradient(ellipse at 50% 50%, rgba(255, 185, 110, 0.32) 0%, rgba(200, 130, 75, 0.15) 50%, transparent 80%)',
          }}
        />
      </div>

      {/* 2. Balanced 3-Section Overlay: ORDER (Left) | Coffee Drink (Middle) | COFFEE + Welcome (Right) */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-3 sm:px-8 md:px-12 my-auto pointer-events-none">
        <div className="w-full flex flex-row items-center justify-between">
          
          {/* Left Column: ORDER */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="flex-1 flex justify-start text-left"
          >
            <h1
              id="hero-order-title"
              className="font-geo font-black text-[28px] xs:text-[34px] sm:text-6xl md:text-7xl lg:text-[100px] xl:text-[116px] leading-[0.88] tracking-tighter text-white uppercase drop-shadow-[0_8px_24px_rgba(20,10,5,0.6)] select-none pl-0 sm:pl-4"
            >
              ORDER
            </h1>
          </motion.div>

          {/* Middle Spacer: Keeps the Center Coffee Cup completely open and visible without pushing text off-screen on phones */}
          <div className="w-20 xs:w-28 sm:w-48 md:w-64 lg:w-80 xl:w-96 flex-shrink-0 pointer-events-none" aria-hidden="true" />

          {/* Right Column: COFFEE + Welcome */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="flex-1 flex flex-col items-end text-right pr-0 sm:pr-4"
          >
            <h2
              id="hero-coffee-title"
              className="font-geo font-black text-[28px] xs:text-[34px] sm:text-6xl md:text-7xl lg:text-[100px] xl:text-[116px] leading-[0.88] tracking-tighter text-white uppercase drop-shadow-[0_8px_24px_rgba(20,10,5,0.6)] select-none"
            >
              COFFEE
            </h2>
            
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              id="hero-welcome-subtitle"
              className={`font-script text-xl xs:text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-white mt-0.5 sm:-mt-2 select-none italic transition-all duration-700 ${
                isChill
                  ? 'drop-shadow-[0_4px_16px_rgba(240,180,95,0.6)] text-[#FFFDF8]'
                  : 'drop-shadow-[0_4px_14px_rgba(20,10,5,0.65)]'
              }`}
            >
              Welcome
            </motion.p>
          </motion.div>

        </div>
      </div>

      {/* 4. Bottom Controls: Explore CTA + Premium Chill Mood Pill Switch */}
      <div className="relative z-10 w-full flex flex-col justify-center items-center gap-3 sm:gap-4 px-4 pb-1 sm:pb-3">
        {/* Explore Menu & Drinks */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          type="button"
          onClick={handleScrollToMenu}
          aria-label="Scroll to Menu"
          className="flex items-center gap-2.5 bg-[#FAF7F2] hover:bg-white text-[#3B2219] px-7 py-3 rounded-full font-geo text-xs sm:text-sm font-black uppercase tracking-wider transition-all duration-200 shadow-xl hover:scale-105 active:scale-95 cursor-pointer touch-manipulation min-h-[44px]"
        >
          <span>Explore Menu & Drinks</span>
          <ChevronDown className="w-4 h-4 text-[#3B2219]" />
        </motion.button>

        {/* Premium Chill Mood Pill Toggle (Inspired by Reference Image) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="w-full flex justify-center"
        >
          <ChillMoodToggle />
        </motion.div>
      </div>
    </section>
  );
};
