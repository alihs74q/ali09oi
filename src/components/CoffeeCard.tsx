import React from 'react';
import { CoffeeItem } from '../types';
import { Heart, Check, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { ProductImage } from './ProductImage';
import { useCurrency } from '../context/CurrencyContext';
import { useLikes } from '../context/LikesContext';

interface CoffeeCardProps {
  item: CoffeeItem;
  onAddToCart: (item: CoffeeItem) => void;
  onSelectProduct?: (item: CoffeeItem) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  isAddedRecently: boolean;
}

export const CoffeeCard: React.FC<CoffeeCardProps> = ({
  item,
  onAddToCart,
  onSelectProduct,
  isWishlisted,
  onToggleWishlist,
  isAddedRecently,
}) => {
  const { formatPrice } = useCurrency();
  const { getLikes } = useLikes();
  const likeCount = getLikes(item.id);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      onClick={() => onSelectProduct && onSelectProduct(item)}
      id={`coffee-card-${item.id}`}
      className="bg-transparent rounded-3xl p-3 sm:p-5 flex flex-col justify-between border-0 shadow-none relative group w-full select-none cursor-pointer hover:scale-102 transition-transform duration-300"
    >
      {/* Top Bar: Wishlist Heart on Top Right of Product (Disabled for Shisha) */}
      {item.category !== 'Shisha' && (
        <div className="absolute top-2 right-3 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(item.id);
            }}
            id={`wishlist-btn-${item.id}`}
            aria-label={`${likeCount} likes for ${item.name}. Click to like.`}
            className={`min-h-[44px] h-10 px-3 rounded-full flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-sm border backdrop-blur-xs touch-action-manipulation active:scale-95 ${
              isWishlisted
                ? 'bg-white/95 text-rose-600 border-rose-200 scale-105 shadow-md'
                : 'bg-white/85 hover:bg-white text-rose-500/80 hover:text-rose-600 border-white/60'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : 'fill-rose-500/20 text-rose-500'}`} />
            <span className="font-geo text-xs font-black leading-none">{likeCount}</span>
          </button>
        </div>
      )}

      {/* Product Image: Pure Floating Drink in Mid-Air */}
      <div
        id={`image-container-${item.id}`}
        className="w-full h-40 sm:h-48 flex flex-col items-center justify-center relative my-1 pointer-events-none"
      >
        <motion.div 
          animate={{ y: [-3, 3, -3] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-full h-full flex flex-col items-center justify-center"
        >
          <ProductImage item={item} size="md" />
        </motion.div>
      </div>

      {/* Bottom Section: Clean Background Card for Name, Price, and To Cart Button */}
      <div className="w-full bg-[#EFEAE1] rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-[#3B2219]/10 shadow-md backdrop-blur-xs z-20">
        {/* Product Name */}
        <div className="min-h-[2.75rem] sm:min-h-[3.25rem] flex items-center mb-2">
          <h3
            id={`coffee-title-${item.id}`}
            className="w-full font-geo text-[15px] sm:text-base md:text-lg font-black text-[#3B2219] tracking-tight leading-snug line-clamp-2 hover:text-[#3D4A2B] transition-colors"
            title={item.name}
          >
            {item.name}
          </h3>
        </div>

        {/* Price & To Cart Button Row */}
        <div className="flex items-center justify-between gap-2">
          <span
            id={`coffee-price-${item.id}`}
            className="font-geo text-base sm:text-lg font-black text-[#3B2219] whitespace-nowrap"
          >
            {formatPrice(item.price)}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(item);
            }}
            id={`add-to-cart-btn-${item.id}`}
            className={`min-h-[44px] px-4 py-2 rounded-full font-geo text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 shadow-sm shrink-0 touch-action-manipulation ${
              isAddedRecently
                ? 'bg-emerald-700 text-white'
                : 'bg-[#3D4A2B] hover:bg-[#2F3A20] text-white hover:shadow-md'
            }`}
          >
            {isAddedRecently ? (
              <>
                <Check className="w-4 h-4" />
                <span>ADDED</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>TO CART</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
};
