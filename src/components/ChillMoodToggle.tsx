import React, { useRef, useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useChillMood } from '../context/ChillMoodContext';
import { IcedLatteCup } from './IcedLatteCup';

export const ChillMoodToggle: React.FC = () => {
  const { isChill, toggleChillMood } = useChillMood();
  const trayRef = useRef<HTMLDivElement>(null);
  const [trayWidth, setTrayWidth] = useState<number>(370);
  const shouldReduceMotion = useReducedMotion();

  // Responsive measurement to dynamically adapt slider travel across small and large screens
  useEffect(() => {
    if (!trayRef.current) return;
    const updateSize = () => {
      if (trayRef.current) {
        setTrayWidth(trayRef.current.offsetWidth);
      }
    };

    updateSize();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSize);
      ro.observe(trayRef.current);
    }

    window.addEventListener('resize', updateSize);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Compute knob diameter and travel distance
  // Mobile (<640px): Tray ~98px, Knob ~78px, travel distance = trayWidth - knob - padding*2
  // Desktop (>=640px): Tray ~114px, Knob ~92px
  const isSm = typeof window !== 'undefined' && window.innerWidth >= 640;
  const knobSize = isSm ? 92 : 78;
  const outerPadding = isSm ? 11 : 10;
  const travelDistance = Math.max(0, trayWidth - knobSize - outerPadding * 2);

  return (
    <div className="w-full flex flex-col items-center select-none py-1">
      {/* 
        The Ceramic Pill Tray Button 
        Directly inspired by the editorial reference artwork:
        - Elongated matte ivory ceramic dish
        - Soft raised rim with delicate highlight and inner crease
        - Realistic studio floor drop shadow
      */}
      <button
        type="button"
        id="chill-mood-toggle-button"
        role="switch"
        aria-checked={isChill}
        aria-label={
          isChill
            ? 'Chill Mood active, stress is off. Press to return to normal mode.'
            : 'Chill Mood inactive. Press to activate Chill Mood with Relax Beat instrumental and warm ambiance.'
        }
        onClick={toggleChillMood}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleChillMood();
          }
        }}
        className="group relative w-[94vw] max-w-[360px] sm:max-w-[420px] h-[100px] sm:h-[116px] p-[3px] rounded-full bg-[#EBE5DC] shadow-[0_22px_44px_-10px_rgba(45,22,12,0.24),0_8px_18px_-4px_rgba(45,22,12,0.12)] cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#7A2E16] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] touch-manipulation hover:scale-[1.01] active:scale-[0.99] transition-transform duration-200 border border-[#DDD5C8]"
      >
        {/* Recessed Ceramic Tray Surface */}
        <div
          ref={trayRef}
          className="relative w-full h-full rounded-full bg-[#EFEBE3] shadow-[inset_0_3px_6px_rgba(100,75,55,0.09),inset_0_-2px_4px_rgba(255,255,255,0.95)] border border-[#FAF7F2]/60 overflow-visible flex items-center justify-between px-3 sm:px-4"
        >
          {/* ============================================================
              LEFT ZONE:
              - When OFF: Ceramic Puck rests here (via animated slider)
              - When ON: "CHILL MOOD ON" typography appears here
             ============================================================ */}
          <div className="w-1/2 flex items-center justify-center pointer-events-none select-none z-0">
            <motion.div
              initial={false}
              animate={{
                opacity: isChill ? 1 : 0,
                x: isChill ? 0 : -14,
                scale: isChill ? 1 : 0.92,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.05 }
                  : { duration: 0.32, ease: 'easeOut' }
              }
              className="flex flex-col items-center justify-center text-center"
              aria-hidden={!isChill}
            >
              <span className="font-geo font-black text-2xl sm:text-[34px] tracking-tight text-[#7A2E16] uppercase leading-none">
                CHILL
              </span>
              <span className="font-condensed font-medium text-base sm:text-xl tracking-[0.14em] text-[#7A2E16] uppercase leading-none mt-1 sm:mt-1.5">
                MOOD ON
              </span>
            </motion.div>
          </div>

          {/* ============================================================
              RIGHT ZONE:
              - When OFF: "STRESS OFF" typography appears here
              - When ON: Iced Latte Glass rests here (via animated slider)
             ============================================================ */}
          <div className="w-1/2 flex items-center justify-center pointer-events-none select-none z-0">
            <motion.div
              initial={false}
              animate={{
                opacity: isChill ? 0 : 1,
                x: isChill ? 14 : 0,
                scale: isChill ? 0.92 : 1,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.05 }
                  : { duration: 0.32, ease: 'easeOut' }
              }
              className="flex flex-col items-center justify-center text-center"
              aria-hidden={isChill}
            >
              <span className="font-condensed font-medium text-base sm:text-xl tracking-[0.14em] text-[#7A2E16] uppercase leading-none">
                STRESS
              </span>
              <span className="font-geo font-black text-2xl sm:text-[34px] tracking-tight text-[#7A2E16] uppercase leading-none mt-1 sm:mt-1.5">
                OFF
              </span>
            </motion.div>
          </div>

          {/* ============================================================
              THE SLIDING ELEMENT:
              - In OFF state: Positioned on the left as the clean, minimal 
                3D ceramic cylinder puck (from the top illustration).
              - In ON state: Slides to the right, presenting the ribbed 
                iced latte glass with straw (from the bottom illustration).
             ============================================================ */}
          <motion.div
            animate={{
              x: isChill ? travelDistance : 0,
            }}
            transition={
              shouldReduceMotion
                ? { duration: 0.05 }
                : { type: 'spring', stiffness: 340, damping: 26 }
            }
            className="absolute top-[9px] sm:top-[11px] left-[10px] sm:left-[11px] pointer-events-none z-10 flex items-center justify-center"
            style={{
              width: `${knobSize}px`,
              height: `${knobSize}px`,
            }}
          >
            {/* 1. OFF STATE VISUAL: 3D Ceramic Puck (exact match to top image) */}
            <motion.div
              initial={false}
              animate={{
                opacity: isChill ? 0 : 1,
                scale: isChill ? 0.82 : 1,
              }}
              transition={{ duration: 0.24 }}
              className="absolute inset-0 rounded-full bg-gradient-to-b from-[#FAF7F2] to-[#EBE4DA] border border-[#E3DBD0] border-b-[5px] sm:border-b-[6px] border-b-[#D6CDC0] shadow-[6px_10px_18px_rgba(100,75,55,0.22),2px_4px_6px_rgba(100,75,55,0.12),inset_0_2px_2px_rgba(255,255,255,0.95),inset_0_-1px_2px_rgba(160,135,115,0.2)]"
            />

            {/* 2. ON STATE VISUAL: Takeaway Iced Latte Cup with Lid & Straw (exact match to image) */}
            <motion.div
              initial={false}
              animate={{
                opacity: isChill ? 1 : 0,
                scale: isChill ? 1 : 0.75,
                y: isChill ? -14 : 8,
              }}
              transition={{ duration: 0.28, delay: isChill ? 0.04 : 0 }}
              className="absolute -top-5 sm:-top-7 w-[68px] h-[122px] sm:w-[78px] sm:h-[138px] flex items-end justify-center pointer-events-none"
            >
              <IcedLatteCup className="w-full h-full" isChill={isChill} />
            </motion.div>
          </motion.div>
        </div>
      </button>

      {/* Subtle editorial brand caption matching the "Le Fleur" aesthetic in the reference image */}
      <span className="font-script text-[#7A2E16]/70 text-sm sm:text-base mt-2 tracking-wide italic select-none">
        Oliva Relax Beat
      </span>
    </div>
  );
};
