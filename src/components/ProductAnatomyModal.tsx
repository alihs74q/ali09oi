import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CoffeeItem } from '../types';
import { ProductImage } from './ProductImage';
import { useCurrency } from '../context/CurrencyContext';
import { useLikes } from '../context/LikesContext';
import { 
  X, 
  ShoppingBag, 
  Check, 
  Heart, 
  Flame,
  Leaf
} from 'lucide-react';

interface ProductAnatomyModalProps {
  item: CoffeeItem | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: CoffeeItem) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  isAddedRecently: boolean;
}

// Smooth easing number counter component (Inspired by Anime.js & Motion easing curves)
const AnimatedCount: React.FC<{
  value: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
}> = ({ value, duration = 1200, decimals = 0, suffix = '' }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Ease out exponential curve
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = easeProgress * value;

      setDisplayValue(decimals > 0 ? parseFloat(current.toFixed(decimals)) : Math.round(current));

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [value, duration, decimals]);

  return <span>{displayValue}{suffix}</span>;
};

export const ProductAnatomyModal: React.FC<ProductAnatomyModalProps> = ({
  item,
  isOpen,
  onClose,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  isAddedRecently,
}) => {
  const { formatPrice } = useCurrency();
  const { getLikes } = useLikes();
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!item) return null;

  // Macro values with dynamic fallbacks
  const calories = item.nutrition?.calories || item.calories || 210;
  const protein = item.nutrition?.protein || 14;
  const carbs = item.nutrition?.carbs || 24;
  const fat = item.nutrition?.fat || 7;
  const caffeine = item.nutrition?.caffeine || 150;

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          id="product-nutrition-modal-root"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Subtle Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2D1B15]/50 backdrop-blur-sm cursor-pointer"
          />

          {/* Compact Modal Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative w-full max-w-sm sm:max-w-md bg-[#FBF7EE] text-[#3B2219] rounded-3xl border border-[#3B2219]/15 shadow-2xl overflow-hidden z-10 p-5 sm:p-6 my-auto flex flex-col select-none"
          >
            {/* Top Bar: Only Clean Action Controls (Wishlist & Close) */}
            <div className="flex items-center justify-end gap-1.5 w-full -mt-1 -mr-1 mb-1">
              {/* Wishlist / Like Button (Disabled for Shisha) */}
              {item.category !== 'Shisha' && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(item.id)}
                  className={`h-8 px-2.5 rounded-full transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 text-xs font-geo font-black ${
                    isWishlisted 
                      ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200' 
                      : 'bg-white/80 text-[#3B2219]/70 hover:text-rose-600 hover:bg-white'
                  }`}
                  aria-label="Wishlist"
                >
                  <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current text-rose-600' : 'text-rose-500/70'}`} />
                  <span>{getLikes(item.id)}</span>
                </button>
              )}

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-white/80 hover:bg-[#3B2219] text-[#3B2219] hover:text-white transition-all cursor-pointer shadow-2xs"
                aria-label="Close modal"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Compact Floating Product Graphic (Clean & Smaller) */}
            <div className="relative w-full h-32 sm:h-36 flex items-center justify-center pointer-events-none select-none my-1">
              <motion.div 
                initial={{ scale: 0.8, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.1 }}
                className="relative w-full h-full flex flex-col items-center justify-center"
              >
                <ProductImage item={item} size="sm" />
              </motion.div>
            </div>

            {/* Big Hero KCAL Section */}
            <motion.div 
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24, delay: 0.15 }}
              className="w-full flex flex-col items-center justify-center py-2 sm:py-3 my-1"
            >
              <div className="flex items-baseline justify-center gap-1.5">
                <span className="font-geo text-5xl sm:text-6xl font-black text-[#3B2219] tracking-tight leading-none">
                  <AnimatedCount value={calories} duration={1100} />
                </span>
                <span className="font-geo text-sm sm:text-base font-black text-[#3D4A2B] tracking-wider uppercase">
                  KCAL
                </span>
              </div>
              <span className="text-[10px] font-geo font-bold text-[#3B2219]/50 tracking-[0.2em] uppercase mt-0.5">
                ENERGY PER SERVING
              </span>
            </motion.div>

            {/* Animated Macro Tiles with Count-Up Numbers & Progress Meters */}
            <div className="w-full bg-[#EFE9DD] rounded-2xl p-3 sm:p-3.5 border border-[#3B2219]/15 mb-3">
              <div className="grid grid-cols-4 gap-2 text-center">
                
                {/* 1. Protein Tile */}
                <motion.div 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white rounded-xl p-2 sm:p-2.5 border border-[#3B2219]/10 shadow-2xs flex flex-col justify-between"
                >
                  <span className="font-geo text-[9px] font-black uppercase tracking-wider text-[#3B2219]/60 block">
                    PROTEIN
                  </span>
                  <span className="font-geo text-base sm:text-lg font-black text-sky-700 block my-0.5">
                    <AnimatedCount value={protein} duration={1200} suffix="g" />
                  </span>
                  {/* Animated Bar */}
                  <div className="w-full h-1 bg-sky-100 rounded-full overflow-hidden mt-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (protein / 30) * 100)}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
                      className="h-full bg-sky-600 rounded-full"
                    />
                  </div>
                </motion.div>

                {/* 2. Carbs Tile */}
                <motion.div 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.26 }}
                  className="bg-white rounded-xl p-2 sm:p-2.5 border border-[#3B2219]/10 shadow-2xs flex flex-col justify-between"
                >
                  <span className="font-geo text-[9px] font-black uppercase tracking-wider text-[#3B2219]/60 block">
                    CARBS
                  </span>
                  <span className="font-geo text-base sm:text-lg font-black text-amber-700 block my-0.5">
                    <AnimatedCount value={carbs} duration={1200} suffix="g" />
                  </span>
                  {/* Animated Bar */}
                  <div className="w-full h-1 bg-amber-100 rounded-full overflow-hidden mt-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (carbs / 50) * 100)}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.26 }}
                      className="h-full bg-amber-500 rounded-full"
                    />
                  </div>
                </motion.div>

                {/* 3. Fat Tile */}
                <motion.div 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32 }}
                  className="bg-white rounded-xl p-2 sm:p-2.5 border border-[#3B2219]/10 shadow-2xs flex flex-col justify-between"
                >
                  <span className="font-geo text-[9px] font-black uppercase tracking-wider text-[#3B2219]/60 block">
                    FAT
                  </span>
                  <span className="font-geo text-base sm:text-lg font-black text-emerald-700 block my-0.5">
                    <AnimatedCount value={fat} duration={1200} suffix="g" />
                  </span>
                  {/* Animated Bar */}
                  <div className="w-full h-1 bg-emerald-100 rounded-full overflow-hidden mt-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (fat / 20) * 100)}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.32 }}
                      className="h-full bg-emerald-600 rounded-full"
                    />
                  </div>
                </motion.div>

                {/* 4. Caffeine Tile */}
                <motion.div 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.38 }}
                  className="bg-white rounded-xl p-2 sm:p-2.5 border border-[#3B2219]/10 shadow-2xs flex flex-col justify-between"
                >
                  <span className="font-geo text-[9px] font-black uppercase tracking-wider text-[#3B2219]/60 block">
                    CAFFEINE
                  </span>
                  <span className="font-geo text-base sm:text-lg font-black text-[#3B2219] block my-0.5">
                    <AnimatedCount value={caffeine} duration={1200} suffix="mg" />
                  </span>
                  {/* Animated Bar */}
                  <div className="w-full h-1 bg-orange-100 rounded-full overflow-hidden mt-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (caffeine / 200) * 100)}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.38 }}
                      className="h-full bg-[#3B2219] rounded-full"
                    />
                  </div>
                </motion.div>

              </div>
            </div>

            {/* Ingredients Line */}
            {item.ingredients && (
              <div className="bg-white/70 rounded-xl p-2.5 border border-[#3B2219]/10 mb-4 text-left">
                <span className="font-geo text-[10px] font-black uppercase tracking-wider text-[#3B2219] flex items-center gap-1 mb-1">
                  <Leaf className="w-3 h-3 text-[#3D4A2B]" />
                  <span>Ingredients</span>
                </span>
                <p className="text-xs text-[#3B2219]/80 font-normal leading-snug">
                  {item.ingredients}
                </p>
              </div>
            )}

            {/* Bottom Add to Cart CTA */}
            <button
              type="button"
              onClick={() => onAddToCart(item)}
              className={`w-full py-2.5 px-4 rounded-full font-geo text-xs sm:text-sm font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95 ${
                isAddedRecently
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#3D4A2B] hover:bg-[#2F3A20] text-white hover:shadow-md'
              }`}
            >
              {isAddedRecently ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart • {formatPrice(item.price)}</span>
                </>
              )}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
