import React from 'react';
import { CoffeeItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  Dna, 
  Wheat, 
  Droplet, 
  Sparkles, 
  Coffee, 
  X, 
  CheckCircle2, 
  Info 
} from 'lucide-react';

interface ProductNutritionHUDProps {
  item: CoffeeItem;
  onClose?: () => void;
  compact?: boolean;
}

export const ProductNutritionHUD: React.FC<ProductNutritionHUDProps> = ({
  item,
  onClose,
  compact = false,
}) => {
  const nutrition = item.nutrition || {
    calories: item.calories || 150,
    protein: 6,
    carbs: 22,
    fat: 5,
    sugar: 14,
    fiber: 2,
    caffeine: 120,
    micronutrients: ['Antioxidants', 'Potassium', 'Calcium'],
  };

  const totalMacroGrams = Math.max(1, nutrition.protein + nutrition.carbs + nutrition.fat);
  const proteinPercent = Math.round((nutrition.protein / totalMacroGrams) * 100);
  const carbsPercent = Math.round((nutrition.carbs / totalMacroGrams) * 100);
  const fatPercent = Math.round((nutrition.fat / totalMacroGrams) * 100);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
      className={`w-full overflow-hidden rounded-2xl relative border border-white/80 backdrop-blur-xl shadow-[0_16px_36px_-8px_rgba(59,34,25,0.18)] ${
        compact 
          ? 'p-3.5 bg-gradient-to-b from-[#FAF7F2]/95 via-white/95 to-[#EFEAE1]/90 text-[#3B2219]' 
          : 'p-4 sm:p-5 bg-gradient-to-b from-[#FAF7F2]/95 via-white/95 to-[#EFEAE1]/95 text-[#3B2219]'
      }`}
      style={{
        boxShadow: `0 14px 30px -6px ${item.accentColor || '#3B2219'}25`,
      }}
    >
      {/* Subtle ambient gradient orb */}
      <div 
        className="absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl opacity-25 pointer-events-none"
        style={{ backgroundColor: item.accentColor || '#A77958' }}
      />

      {/* Top Header Row: Calorie Hero & Close */}
      <div className="flex items-start justify-between gap-2 mb-3 relative z-10">
        <div>
          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-geo font-extrabold uppercase tracking-widest text-[#3D4A2B]">
            <Sparkles className="w-3 h-3 text-[#3D4A2B]" />
            <span>Nutrition & Macro Breakdown</span>
          </div>
          
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-geo font-black text-2xl sm:text-3xl text-[#3B2219] tracking-tight">
              {nutrition.calories}
            </span>
            <span className="font-geo font-bold text-xs sm:text-sm text-[#3B2219]/70 uppercase">
              Kcal
            </span>
            {nutrition.caffeine !== undefined && nutrition.caffeine > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#3B2219]/10 text-[#3B2219] font-geo font-extrabold text-[10px] flex items-center gap-1">
                <Coffee className="w-2.5 h-2.5" />
                {nutrition.caffeine}mg caffeine
              </span>
            )}
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close nutrition panel"
            className="p-1 rounded-full bg-[#3B2219]/5 hover:bg-[#3B2219]/15 text-[#3B2219]/60 hover:text-[#3B2219] transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Futuristic Floating Macro Cards (Matching Reference HUD) */}
      <div className="grid grid-cols-3 gap-2 mb-3.5 relative z-10">
        {/* PROTEIN HUD Block */}
        <div className="p-2.5 rounded-xl bg-white/80 border border-[#3B2219]/10 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-geo font-black uppercase text-sky-700 tracking-wider">
            <span>PROTEIN</span>
            <Dna className="w-3 h-3 opacity-70" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="font-geo font-black text-base sm:text-lg text-[#3B2219]">
              {nutrition.protein}g
            </span>
            <span className="text-[9px] font-geo font-bold text-[#3B2219]/50">
              ({proteinPercent}%)
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-[#3B2219]/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (nutrition.protein / 35) * 100)}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full bg-sky-500 rounded-full" 
            />
          </div>
        </div>

        {/* CARBS HUD Block */}
        <div className="p-2.5 rounded-xl bg-white/80 border border-[#3B2219]/10 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-geo font-black uppercase text-amber-700 tracking-wider">
            <span>CARBS</span>
            <Wheat className="w-3 h-3 opacity-70" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="font-geo font-black text-base sm:text-lg text-[#3B2219]">
              {nutrition.carbs}g
            </span>
            <span className="text-[9px] font-geo font-bold text-[#3B2219]/50">
              ({carbsPercent}%)
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-[#3B2219]/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (nutrition.carbs / 55) * 100)}%` }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.05 }}
              className="h-full bg-amber-500 rounded-full" 
            />
          </div>
        </div>

        {/* FAT HUD Block */}
        <div className="p-2.5 rounded-xl bg-white/80 border border-[#3B2219]/10 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-geo font-black uppercase text-emerald-700 tracking-wider">
            <span>FAT</span>
            <Droplet className="w-3 h-3 opacity-70" />
          </div>
          <div className="my-1 flex items-baseline gap-1">
            <span className="font-geo font-black text-base sm:text-lg text-[#3B2219]">
              {nutrition.fat}g
            </span>
            <span className="text-[9px] font-geo font-bold text-[#3B2219]/50">
              ({fatPercent}%)
            </span>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-[#3B2219]/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (nutrition.fat / 30) * 100)}%` }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
              className="h-full bg-emerald-500 rounded-full" 
            />
          </div>
        </div>
      </div>

      {/* Detailed Ingredients Section */}
      <div className="pt-2 border-t border-[#3B2219]/10 relative z-10">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Info className="w-3 h-3 text-[#A77958]" />
          <span className="font-geo font-extrabold text-[10px] uppercase tracking-wider text-[#3B2219]/80">
            Fresh Court Ingredients
          </span>
        </div>

        {item.detailedIngredients && item.detailedIngredients.length > 0 ? (
          <ul className="space-y-1 mb-2.5">
            {item.detailedIngredients.map((ing, idx) => (
              <li 
                key={idx} 
                className="flex items-start gap-1.5 text-[11px] text-[#3B2219]/85 font-medium leading-tight"
              >
                <CheckCircle2 className="w-3 h-3 text-[#3D4A2B] shrink-0 mt-0.5" />
                <span>{ing}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[11px] text-[#3B2219]/85 leading-snug mb-2 font-medium">
            {item.ingredients}
          </p>
        )}

        {/* Micronutrients / Bioactive Tags (Inspired by Vitamin B12, Selenium badges in reference image) */}
        {nutrition.micronutrients && nutrition.micronutrients.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 mt-2 pt-2 border-t border-[#3B2219]/5">
            <span className="text-[9px] font-geo font-black text-[#3B2219]/50 uppercase tracking-widest mr-0.5">
              Vitamins & Bioactives:
            </span>
            {nutrition.micronutrients.map((micro, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md bg-white/90 border border-[#3B2219]/10 text-[9px] font-geo font-bold text-[#3B2219]/80 shadow-2xs"
              >
                {micro}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
