import React from 'react';
import { CoffeeItem } from '../types';
import { useProducts } from '../context/ProductContext';
import { useCurrency } from '../context/CurrencyContext';
import { ProductImage } from './ProductImage';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (item: CoffeeItem) => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  onClose,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
}) => {
  const { products } = useProducts();
  const { formatPrice } = useCurrency();
  const wishlistedItems = products.filter(
    (i) => wishlistIds.includes(i.id) && i.category !== 'Shisha'
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#3B2219]/40 backdrop-blur-xs cursor-pointer"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative z-10 w-full max-w-lg bg-[#FAF7F2] rounded-3xl shadow-2xl border border-[#3B2219]/10 overflow-hidden flex flex-col max-h-[85vh]"
          >
            {/* Header */}
            <div className="p-6 border-b border-[#3B2219]/10 flex items-center justify-between bg-white/60">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-red-50 text-red-500">
                  <Heart className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-geo text-lg font-black text-[#3B2219] uppercase tracking-tight">
                    Saved Favorites
                  </h3>
                  <span className="font-geo text-xs text-[#3B2219]/60">
                    {wishlistedItems.length} items in your wishlist
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-[#3B2219]/60 hover:text-[#3B2219] hover:bg-[#3B2219]/10 rounded-full transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {wishlistedItems.length === 0 ? (
                <div className="text-center py-12 text-[#3B2219]/60">
                  <Heart className="w-12 h-12 stroke-[1.2] mb-3 mx-auto text-[#A77958]/30" />
                  <p className="font-geo font-bold text-base text-[#3B2219]">No favorites saved yet</p>
                  <p className="text-xs mt-1 max-w-xs mx-auto">
                    Click the heart icon on any coffee card to bookmark it for later.
                  </p>
                </div>
              ) : (
                wishlistedItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#EFEAE1] rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 border border-[#3B2219]/5"
                  >
                    <div className="w-12 h-12 shrink-0 flex items-center justify-center">
                      <ProductImage item={item} size="sm" className="scale-75 origin-center" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-geo font-bold text-sm sm:text-base text-[#3B2219] truncate">
                        {item.name}
                      </h4>
                      <p className="text-xs text-[#3B2219]/60 line-clamp-1">{item.ingredients}</p>
                      <span className="font-geo text-sm font-black text-[#A77958] mt-0.5 block">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onAddToCart(item);
                        }}
                        className="bg-white hover:bg-[#3B2219] text-[#3B2219] hover:text-white px-3.5 py-1.5 rounded-full font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>to cart</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(item.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                        title="Remove from favorites"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
