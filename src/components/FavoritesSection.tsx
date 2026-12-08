import React, { useState, useEffect } from 'react';
import { CoffeeItem } from '../types';
import { useProducts } from '../context/ProductContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLikes } from '../context/LikesContext';
import { ProductImage } from './ProductImage';
import { 
  Heart, 
  Shuffle, 
  ShoppingBag, 
  Check, 
  X, 
  ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FavoritesSectionProps {
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (item: CoffeeItem) => void;
  onSelectProduct?: (item: CoffeeItem) => void;
  recentAddedId?: string | null;
}

export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
  recentAddedId,
}) => {
  const { products } = useProducts();
  const { formatPrice } = useCurrency();
  const { getLikes } = useLikes();

  // Filter products to only those liked by the user (strictly excluding Shisha)
  const likedProducts = products.filter(
    (item) => wishlistIds.includes(item.id) && item.category !== 'Shisha'
  );

  // Random item picker states
  const [isPicking, setIsPicking] = useState<boolean>(false);
  const [highlightedDrink, setHighlightedDrink] = useState<CoffeeItem | null>(null);
  const [spotlightResult, setSpotlightResult] = useState<CoffeeItem | null>(null);

  // 3-second sequential rotation states (for > 4 favorites)
  const [tick, setTick] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // When more than 4 favorites are present, advance the rotation tick every 3 seconds
  useEffect(() => {
    if (likedProducts.length <= 4 || isPaused) return;

    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 3000);

    return () => clearInterval(timer);
  }, [likedProducts.length, isPaused]);

  // Non-random, sequential 4-slot conveyor:
  // When total > 4, exactly ONE slot changes every 3 seconds to reveal the next item in sequence
  const getSlotItem = (slotIndex: number): CoffeeItem => {
    const N = likedProducts.length;
    if (N <= 4) {
      return likedProducts[slotIndex % N];
    }
    if (tick < slotIndex + 1) {
      return likedProducts[slotIndex % N];
    }
    const lastTick = slotIndex + 1 + 4 * Math.floor((tick - (slotIndex + 1)) / 4);
    const itemIndex = (3 + lastTick) % N;
    return likedProducts[itemIndex];
  };

  // User directive: "suprise me is just for drinks ok hot and cold ok"
  const isDrink = (p: CoffeeItem) => p.category === 'Cold Drinks' || p.category === 'Hot Drinks';

  // Pick a random favorite strictly from hot and cold drinks
  const handlePickRandomDrink = () => {
    const userLikedDrinks = likedProducts.filter(isDrink);
    const allAvailableDrinks = products.filter(isDrink);
    
    // Prefer user's liked drinks first, fallback to all available hot & cold drinks
    const candidateList = userLikedDrinks.length > 0 ? userLikedDrinks : allAvailableDrinks;

    if (candidateList.length === 0) return;

    setIsPicking(true);
    setSpotlightResult(null);

    let counter = 0;
    const totalCycles = 16;
    const intervalTime = 60;

    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * candidateList.length);
      setHighlightedDrink(candidateList[randomIdx]);
      counter++;

      if (counter >= totalCycles) {
        clearInterval(interval);
        const finalIdx = Math.floor(Math.random() * candidateList.length);
        const chosen = candidateList[finalIdx];
        setHighlightedDrink(chosen);
        setTimeout(() => {
          setIsPicking(false);
          setSpotlightResult(chosen);
        }, 300);
      }
    }, intervalTime);
  };

  // Render individual product card matching the TopSellSection design
  const renderProductCard = (item: CoffeeItem) => {
    const isAddedRecently = recentAddedId === item.id;
    const likes = getLikes(item.id);
    const isCycling = isPicking && highlightedDrink?.id === item.id;

    return (
      <div
        id={`fav-card-${item.id}`}
        onClick={() => onSelectProduct && onSelectProduct(item)}
        className={`bg-[#FAF6F0] hover:bg-[#F6EFE6] rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between border transition-all duration-300 relative group cursor-pointer select-none h-full shadow-sm hover:shadow-md ${
          isCycling
            ? 'ring-3 ring-[#3D4A2B] border-transparent shadow-xl bg-white'
            : 'border-[#3B2219]/10 hover:border-[#3D4A2B]/30'
        }`}
      >
        {/* Top Bar: Category / Temperature Badge (Left) + Interactive Heart with Live Likes Count (Right) */}
        <div className="flex items-center justify-between gap-1.5 w-full z-20 mb-1">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10.5px] font-geo font-black tracking-wider uppercase shadow-xs bg-[#3D4A2B]/10 text-[#3D4A2B]">
            <span className="whitespace-nowrap">{item.temperature || item.category}</span>
          </div>

          <button
            type="button"
            id={`fav-like-${item.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(item.id);
            }}
            title="Remove from favorites"
            aria-label={`${likes} likes for ${item.name}. Click to remove from favorites.`}
            className="h-7.5 sm:h-8 px-2 sm:px-2.5 rounded-full flex items-center gap-1 transition-all duration-200 cursor-pointer shadow-xs border bg-rose-50 text-rose-600 border-rose-200 shadow-rose-500/10 touch-action-manipulation active:scale-90"
          >
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
            <span className="font-geo text-[11px] sm:text-xs font-black leading-none">
              {likes}
            </span>
          </button>
        </div>

        {/* Floating Product Image */}
        <div className="w-full h-32 xs:h-36 sm:h-44 flex items-center justify-center relative my-1 pointer-events-none">
          <motion.div
            animate={{ y: [-2, 2, -2] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-full h-full flex items-center justify-center"
          >
            <ProductImage item={item} size="md" />
          </motion.div>
        </div>

        {/* Bottom Content Card */}
        <div className="w-full bg-white/90 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 border border-[#3B2219]/10 shadow-2xs mt-auto">
          <span className="text-[9px] sm:text-[10px] font-geo font-bold uppercase tracking-wider text-[#3D4A2B] block truncate mb-0.5">
            {item.category}
          </span>

          <div className="min-h-[2.4rem] sm:min-h-[2.75rem] flex items-center mb-1.5">
            <h3 
              className="w-full font-geo text-xs sm:text-sm font-black text-[#3B2219] tracking-tight leading-snug line-clamp-2 hover:text-[#3D4A2B] transition-colors"
              title={item.name}
            >
              {item.name}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#3B2219]/5">
            <span className="font-geo text-xs sm:text-sm font-black text-[#3B2219] whitespace-nowrap">
              {formatPrice(item.price)}
            </span>

            <button
              type="button"
              id={`fav-add-btn-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(item);
              }}
              className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-full font-geo text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 active:scale-95 shadow-xs shrink-0 touch-action-manipulation ${
                isAddedRecently
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#3D4A2B] hover:bg-[#2B381F] text-white hover:scale-105'
              }`}
            >
              {isAddedRecently ? (
                <>
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span className="hidden xs:inline">Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3 h-3" />
                  <span>Add</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section 
      id="favorites-section" 
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 relative overflow-hidden"
    >
      {/* Decorative ambient backdrop glow */}
      <div className="absolute top-1/2 -left-20 w-72 h-72 bg-[#3D4A2B]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-72 h-72 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <div className="flex items-baseline gap-2">
            <h2 className="font-geo text-3xl sm:text-4xl md:text-5xl font-black text-[#3B2219] uppercase tracking-tight">
              FAVORITES
            </h2>
            <span className="font-script text-3xl sm:text-4xl md:text-5xl text-[#3D4A2B] select-none italic -ml-1">
              favorites
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#3B2219]/70 mt-1 max-w-md">
            All your bookmarked roasts, bites, desserts, and yogurt bowls in one place.
          </p>
        </div>

        {/* Action Controls: Random Drink Generator Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {likedProducts.length > 4 && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D4A2B]/10 text-[#3D4A2B] text-[11px] font-geo font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Showing 4 of {likedProducts.length} • cycling every 3s
            </span>
          )}

          {/* Randomizer "Pick For Me" Button */}
          <motion.button
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={handlePickRandomDrink}
            disabled={isPicking}
            id="random-favorite-btn"
            className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-[#3D4A2B] to-[#2B381F] text-white rounded-full font-geo text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer group"
          >
            <Shuffle className={`w-3.5 h-3.5 ${isPicking ? 'animate-spin' : 'group-hover:rotate-45 transition-transform'}`} />
            <span>{isPicking ? 'Choosing...' : 'Surprise Me'}</span>
          </motion.button>
        </div>
      </div>

      {/* Spotlit Random Winner Modal / Overlay Banner */}
      <AnimatePresence>
        {spotlightResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 15 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="mb-8 p-5 sm:p-6 bg-gradient-to-r from-[#F7EFE6] via-[#FAF6F0] to-[#EAE2D5] rounded-3xl border-2 border-[#3D4A2B]/20 shadow-xl relative overflow-hidden"
          >
            {/* Close Spotlight Button */}
            <button
              type="button"
              onClick={() => setSpotlightResult(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/80 hover:bg-white text-[#3B2219]/60 hover:text-[#3B2219] transition-colors cursor-pointer shadow-2xs z-20"
              aria-label="Close spotlight"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Drink Image with Spotlight Glow */}
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
                <div className="absolute inset-0 bg-[#3D4A2B]/10 rounded-full blur-xl" />
                <img
                  src={spotlightResult.image || '/logo.png'}
                  alt={spotlightResult.name}
                  className="w-full h-full object-contain relative z-10 drop-shadow-[0_10px_20px_rgba(40,20,10,0.25)]"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Info & Action */}
              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D4A2B] text-white text-[10px] font-geo font-black uppercase tracking-wider mb-2">
                  <span>Random Pick for You</span>
                </div>
                <h3 className="font-geo text-xl sm:text-2xl font-black text-[#3B2219]">
                  {spotlightResult.name}
                </h3>
                {spotlightResult.italianName && (
                  <p className="font-script text-base sm:text-lg text-[#3D4A2B] italic -mt-1">
                    {spotlightResult.italianName}
                  </p>
                )}
                <p className="text-xs text-[#3B2219]/70 mt-1 line-clamp-2 max-w-lg">
                  {spotlightResult.ingredients || spotlightResult.description}
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-4">
                  <span className="font-geo text-xl sm:text-2xl font-black text-[#3B2219]">
                    {formatPrice(spotlightResult.price)}
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => onAddToCart(spotlightResult)}
                    className="px-5 py-2 bg-[#3D4A2B] hover:bg-[#2F3A20] text-white rounded-full font-geo text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Basket</span>
                  </button>

                  {onSelectProduct && (
                    <button
                      type="button"
                      onClick={() => onSelectProduct(spotlightResult)}
                      className="px-4 py-2 bg-white/90 hover:bg-white text-[#3B2219] border border-[#3B2219]/15 rounded-full font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePickRandomDrink}
                    className="px-3.5 py-2 text-[#3D4A2B] hover:text-[#2F3A20] text-xs font-geo font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Spin Again</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Favorites Shelf */}
      {likedProducts.length === 0 ? (
        /* Empty State with Fast Add Prompts */
        <div className="bg-[#FAF7F2] rounded-3xl p-8 sm:p-10 border border-[#3B2219]/10 text-center flex flex-col items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mb-3">
            <Heart className="w-7 h-7 fill-rose-500/20" />
          </div>
          <h3 className="font-geo text-lg sm:text-xl font-bold text-[#3B2219]">
            No Favorites Yet
          </h3>
          <p className="text-xs sm:text-sm text-[#3B2219]/60 max-w-sm mt-1">
            Tap the heart icon <Heart className="w-3.5 h-3.5 inline text-rose-500 fill-rose-500" /> on any drink, dessert, sandwich, or yogurt in the menu below to add it to your favorites!
          </p>
        </div>
      ) : likedProducts.length <= 4 ? (
        /* Static 1 to 4 Favorites Grid (Matching TopSell 2x2 on mobile, 4-col on desktop) */
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {likedProducts.map((item) => (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                className="h-full"
              >
                {renderProductCard(item)}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        /* Sequential Rotating 4-Slot Grid (When > 4 favorites: exactly 1 item changes every 3s) */
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6"
        >
          {[0, 1, 2, 3].map((slotIdx) => {
            const item = getSlotItem(slotIdx);
            if (!item) return null;

            return (
              <div key={`fav-slot-${slotIdx}`} className="relative h-full">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -8 }}
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    className="h-full"
                  >
                    {renderProductCard(item)}
                  </motion.div>
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
