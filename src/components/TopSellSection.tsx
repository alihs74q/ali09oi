import React from 'react';
import { CoffeeItem } from '../types';
import { Heart, ShoppingBag, Check, Trophy, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ProductImage } from './ProductImage';
import { useCurrency } from '../context/CurrencyContext';
import { useLikes } from '../context/LikesContext';
import { useProducts } from '../context/ProductContext';

interface TopSellSectionProps {
  onAddToCart: (item: CoffeeItem) => void;
  onSelectProduct?: (item: CoffeeItem) => void;
  recentAddedId: string | null;
}

export const TopSellSection: React.FC<TopSellSectionProps> = ({
  onAddToCart,
  onSelectProduct,
  recentAddedId,
}) => {
  const { products } = useProducts();
  const { formatPrice } = useCurrency();
  const { getTopSellProducts, toggleLike, isLiked } = useLikes();

  // Retrieve strictly non-tied, top 4 most-liked products
  // Rule: "when tow product have the same number of likes do not put it until one product have more ok"
  const topSellEntries = getTopSellProducts(products, 4);

  // Helper for rank badge styling
  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          label: '#1 Best Seller',
          bg: 'bg-amber-500 text-white shadow-amber-500/20',
          icon: <Trophy className="w-3 h-3 text-amber-100" />,
        };
      case 2:
        return {
          label: '#2 Trending',
          bg: 'bg-stone-700 text-white shadow-stone-700/20',
          icon: <Flame className="w-3 h-3 text-orange-300" />,
        };
      case 3:
        return {
          label: '#3 Popular',
          bg: 'bg-[#A77958] text-white shadow-[#A77958]/20',
          icon: null,
        };
      default:
        return {
          label: `#${rank} Top Pick`,
          bg: 'bg-[#3D4A2B] text-white shadow-[#3D4A2B]/20',
          icon: null,
        };
    }
  };

  return (
    <section
      id="top-sell-section"
      className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-4 sm:pb-6 relative"
    >
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#3D4A2B]/10 text-[#3D4A2B] text-[10px] sm:text-xs font-geo font-black uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Customer Rankings
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-1.5">
            <h2 className="font-geo text-3xl sm:text-4xl md:text-5xl font-black text-[#3B2219] uppercase tracking-tight">
              TOP SELL
            </h2>
            <span className="font-script text-3xl sm:text-4xl md:text-5xl text-[#3D4A2B] select-none italic -ml-1">
              most loved
            </span>
          </div>
        </div>
      </div>

      {/* 4-Item Non-Swiping Grid: All 4 products always shown in single view */}
      {topSellEntries.length === 0 ? (
        <div className="bg-[#FAF7F2] rounded-3xl p-8 text-center border border-[#3B2219]/10">
          <p className="text-sm font-geo font-bold text-[#3B2219]">
            Put a like on your favorite items below to rank them in the Top Sell list!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {topSellEntries.map(({ item, likes, rank }) => {
              const badge = getRankBadge(rank);
              const userHasLiked = isLiked(item.id);
              const isAddedRecently = recentAddedId === item.id;

              return (
                <motion.div
                  layout
                  key={item.id}
                  id={`top-sell-card-${item.id}`}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                  onClick={() => onSelectProduct && onSelectProduct(item)}
                  className="bg-[#FAF6F0] hover:bg-[#F6EFE6] rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between border border-[#3B2219]/10 shadow-sm hover:shadow-md transition-all duration-300 relative group cursor-pointer select-none"
                >
                  {/* Top Bar: Rank Tag (Left) + Interactive Heart with Live Likes Count (Right) */}
                  <div className="flex items-center justify-between gap-1.5 w-full z-20 mb-1">
                    {/* Rank Badge */}
                    <div
                      className={`inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10.5px] font-geo font-black tracking-wider uppercase shadow-xs ${badge.bg}`}
                    >
                      {badge.icon}
                      <span className="whitespace-nowrap">{badge.label}</span>
                    </div>

                    {/* Customer Like Button with Live Count */}
                    <button
                      type="button"
                      id={`top-sell-like-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(item.id);
                      }}
                      title={userHasLiked ? 'Remove like' : 'Like this product'}
                      aria-label={`${likes} likes for ${item.name}. Click to like.`}
                      className={`h-7.5 sm:h-8 px-2 sm:px-2.5 rounded-full flex items-center gap-1 transition-all duration-200 cursor-pointer shadow-xs border touch-action-manipulation active:scale-90 ${
                        userHasLiked
                          ? 'bg-rose-50 text-rose-600 border-rose-200 shadow-rose-500/10'
                          : 'bg-white/90 hover:bg-white text-[#3B2219]/70 hover:text-rose-600 border-[#3B2219]/10'
                      }`}
                    >
                      <motion.div
                        key={likes}
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            userHasLiked
                              ? 'fill-rose-500 text-rose-500'
                              : 'fill-rose-500/20 text-rose-500/70'
                          }`}
                        />
                      </motion.div>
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
                    {/* Category Label */}
                    <span className="text-[9px] sm:text-[10px] font-geo font-bold uppercase tracking-wider text-[#3D4A2B] block truncate mb-0.5">
                      {item.category}
                    </span>

                    {/* Product Name */}
                    <div className="min-h-[2.4rem] sm:min-h-[2.75rem] flex items-center mb-1.5">
                      <h3 
                        className="w-full font-geo text-xs sm:text-sm font-black text-[#3B2219] tracking-tight leading-snug line-clamp-2 hover:text-[#3D4A2B] transition-colors"
                        title={item.name}
                      >
                        {item.name}
                      </h3>
                    </div>

                    {/* Price & Add to Bag Row */}
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#3B2219]/5">
                      <span className="font-geo text-xs sm:text-sm font-black text-[#3B2219] whitespace-nowrap">
                        {formatPrice(item.price)}
                      </span>

                      <button
                        type="button"
                        id={`top-sell-add-btn-${item.id}`}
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
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};
