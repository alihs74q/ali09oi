import React from 'react';
import { CartItem } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { ProductImage } from './ProductImage';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const { formatPrice, currency } = useCurrency();
  const total = items.reduce(
    (acc, current) => acc + current.coffee.price * current.quantity,
    0
  );
  const totalQuantity = items.reduce((acc, current) => acc + current.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#3B2219]/40 backdrop-blur-xs cursor-pointer"
          />

          {/* Drawer Container */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            id="cart-drawer"
            className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col justify-between border-l border-[#3B2219]/10"
          >
            {/* Drawer Header */}
            <div className="p-6 border-b border-[#3B2219]/10 flex items-center justify-between bg-white/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-[#3D4A2B]/10 text-[#3D4A2B]">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-geo text-lg font-black text-[#3B2219] uppercase tracking-tight">
                    My Basket
                  </h3>
                  <span className="font-geo text-xs text-[#3B2219]/60">
                    {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in basket
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-[11px] font-geo font-bold text-[#3B2219]/60 hover:text-rose-600 px-2 py-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  id="close-cart-btn"
                  aria-label="Close Basket"
                  className="p-2 text-[#3B2219]/60 hover:text-[#3B2219] hover:bg-[#3B2219]/10 rounded-full transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content / Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[#3B2219]/60">
                  <ShoppingBag className="w-12 h-12 stroke-[1.2] mb-3 text-[#3D4A2B]/40" />
                  <p className="font-geo font-bold text-base text-[#3B2219]">Your basket is empty</p>
                  <p className="text-xs mt-1 max-w-xs">
                    Explore our curated drinks menu and click "to cart" to add your favorite roasts.
                  </p>
                </div>
              ) : (
                items.map(({ coffee, quantity }) => (
                  <motion.div
                    key={coffee.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-[#EFEAE1] rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 border border-[#3B2219]/5 shadow-xs"
                  >
                    <div className="w-12 h-12 shrink-0 flex items-center justify-center">
                      <ProductImage item={coffee} size="sm" className="scale-75 origin-center" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-geo font-bold text-sm sm:text-base text-[#3B2219] truncate">
                        {coffee.name}
                      </h4>
                      <p className="text-[11px] text-[#3B2219]/60 line-clamp-1 mt-0.5">
                        {coffee.ingredients}
                      </p>
                      <div className="font-geo text-xs font-black text-[#3D4A2B] mt-1">
                        {formatPrice(coffee.price * quantity)}
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-2 bg-white rounded-full px-2 py-1 shadow-2xs border border-[#3B2219]/5">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(coffee.id, -1)}
                        className="p-1 text-[#3B2219]/70 hover:text-[#3B2219] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        {quantity === 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="font-geo text-xs font-bold w-4 text-center text-[#3B2219]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(coffee.id, 1)}
                        className="p-1 text-[#3B2219]/70 hover:text-[#3B2219] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer Summary Only - No Checkout button */}
            {items.length > 0 && (
              <div className="p-6 border-t border-[#3B2219]/10 bg-white/80 space-y-4">
                <div className="bg-[#FAF7F2] p-4 rounded-2xl border border-[#3B2219]/10 space-y-2">
                  <div className="flex justify-between text-xs text-[#3B2219]/70 font-geo">
                    <span>Items Count</span>
                    <span className="font-bold">{totalQuantity}</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[#3B2219] font-black font-geo text-xl pt-1 border-t border-[#3B2219]/10">
                    <span>Total</span>
                    <span className="text-[#3D4A2B] text-lg sm:text-xl">{formatPrice(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full bg-[#3D4A2B] hover:bg-[#2F3A20] text-white py-3 rounded-full font-geo text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                >
                  Continue Browsing
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
