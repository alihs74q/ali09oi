import React, { useState, useMemo, useEffect } from 'react';
import { CoffeeItem, MainCategory } from '../types';
import { CATEGORY_DEFINITIONS } from '../data/coffeeData';
import { useProducts } from '../context/ProductContext';
import { ArcCarousel3D } from './ArcCarousel3D';
import { CoffeeCard } from './CoffeeCard';
import { 
  ArrowLeft, 
  ShoppingBag, 
  Orbit, 
  LayoutGrid, 
  Sparkles, 
  Flame, 
  Snowflake,
  Coffee,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CategoryProductViewProps {
  category: MainCategory;
  onBack: () => void;
  onSelectOtherCategory: (category: MainCategory) => void;
  onAddToCart: (item: CoffeeItem) => void;
  onSelectProduct: (item: CoffeeItem) => void;
  onOpenBasket: () => void;
  cartCount: number;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  recentAddedId: string | null;
}

const COLD_DRINK_SHORTCUTS = [
  { id: 'all', label: 'All Cold Drinks' },
  { id: 'frappe', label: 'Frappés' },
  { id: 'milkshake', label: 'Milkshakes' },
  { id: 'iced-coffee', label: 'Iced Coffee & Lattes' },
  { id: 'mojitos', label: 'Mojitos & Refreshers' },
  { id: 'smoothie', label: 'Smoothies' },
];

export const CategoryProductView: React.FC<CategoryProductViewProps> = ({
  category,
  onBack,
  onSelectOtherCategory,
  onAddToCart,
  onSelectProduct,
  onOpenBasket,
  cartCount,
  wishlist,
  onToggleWishlist,
  recentAddedId,
}) => {
  const { products } = useProducts();
  const [viewMode, setViewMode] = useState<'3d-arc' | 'grid'>('3d-arc');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');

  // Reset subcategory filter when category changes
  useEffect(() => {
    setSelectedSubCategory('all');
  }, [category]);

  // Find category metadata
  const categoryDef = useMemo(() => {
    return (
      CATEGORY_DEFINITIONS.find((c) => c.id === category) ||
      CATEGORY_DEFINITIONS[0]
    );
  }, [category]);

  // All items for this main category
  const allCategoryProducts = useMemo(() => {
    return products.filter((item) => item.category === category);
  }, [products, category]);

  // Filtered items (applies subcategory shortcut only when in Cold Drinks)
  const categoryProducts = useMemo(() => {
    if (category !== 'Cold Drinks' || selectedSubCategory === 'all') {
      return allCategoryProducts;
    }

    if (selectedSubCategory === 'frappe') {
      return allCategoryProducts.filter((item) => {
        const name = item.name.toLowerCase();
        return name.includes('frappe') || name.includes('frappé');
      });
    }

    if (selectedSubCategory === 'milkshake') {
      return allCategoryProducts.filter((item) => {
        const name = item.name.toLowerCase();
        return name.includes('shake') || name.includes('milkshake');
      });
    }

    if (selectedSubCategory === 'iced-coffee') {
      return allCategoryProducts.filter((item) => {
        const name = item.name.toLowerCase();
        return (
          item.subCategory === 'iced-coffee' ||
          name.includes('latte') ||
          name.includes('brew') ||
          name.includes('macchiato') ||
          name.includes('matcha') ||
          name.includes('americano')
        ) && !name.includes('frappe') && !name.includes('shake');
      });
    }

    if (selectedSubCategory === 'mojitos') {
      return allCategoryProducts.filter((item) => {
        const name = item.name.toLowerCase();
        return (
          name.includes('mojito') ||
          name.includes('tea') ||
          name.includes('crush') ||
          name.includes('refresher') ||
          name.includes('lemonade')
        );
      });
    }

    if (selectedSubCategory === 'smoothie') {
      return allCategoryProducts.filter((item) => {
        const name = item.name.toLowerCase();
        return name.includes('smoothie');
      });
    }

    return allCategoryProducts;
  }, [category, selectedSubCategory, allCategoryProducts]);

  // Count items per shortcut
  const getSubcategoryCount = (subId: string) => {
    if (subId === 'all') return allCategoryProducts.length;
    if (subId === 'frappe') {
      return allCategoryProducts.filter(
        (i) => i.name.toLowerCase().includes('frappe') || i.name.toLowerCase().includes('frappé')
      ).length;
    }
    if (subId === 'milkshake') {
      return allCategoryProducts.filter(
        (i) => i.name.toLowerCase().includes('shake') || i.name.toLowerCase().includes('milkshake')
      ).length;
    }
    if (subId === 'iced-coffee') {
      return allCategoryProducts.filter((i) => {
        const n = i.name.toLowerCase();
        return (
          (i.subCategory === 'iced-coffee' ||
            n.includes('latte') ||
            n.includes('brew') ||
            n.includes('macchiato') ||
            n.includes('matcha') ||
            n.includes('americano')) &&
          !n.includes('frappe') &&
          !n.includes('shake')
        );
      }).length;
    }
    if (subId === 'mojitos') {
      return allCategoryProducts.filter((i) => {
        const n = i.name.toLowerCase();
        return (
          n.includes('mojito') ||
          n.includes('tea') ||
          n.includes('crush') ||
          n.includes('refresher') ||
          n.includes('lemonade')
        );
      }).length;
    }
    if (subId === 'smoothie') {
      return allCategoryProducts.filter((i) =>
        i.name.toLowerCase().includes('smoothie')
      ).length;
    }
    return 0;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="w-full max-w-7xl mx-auto px-3 sm:px-8 md:px-12 pt-3 sm:pt-5 pb-10 sm:pb-14"
    >
      {/* Top Breadcrumb & Return Controls */}
      <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-[#3B2219]/10">
        
        {/* Back Button & Navigation Path */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full bg-white hover:bg-[#FAF7F2] border-2 border-[#3B2219]/15 text-[#3B2219] font-geo font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-sm hover:scale-105 active:scale-95 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">All Categories</span>
            <span className="xs:hidden">All</span>
          </button>

          <div className="flex items-center gap-1 text-xs text-[#3B2219]/60 font-geo font-bold truncate">
            <span className="hidden md:inline">Menu</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60 hidden md:inline shrink-0" />
            <span className="text-[#3B2219] font-black truncate">{category}</span>
          </div>
        </div>

        {/* Right: View Mode Toggle & Basket */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* 3D Arc vs Grid Toggle */}
          <div className="bg-[#EFEAE1] p-0.5 sm:p-1 rounded-full flex items-center border border-[#3B2219]/10 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('3d-arc')}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === '3d-arc'
                  ? 'bg-[#3B2219] text-white shadow-xs'
                  : 'text-[#3B2219]/70 hover:text-[#3B2219]'
              }`}
              title="3D Vertical Feed View"
            >
              <Orbit className="w-3.5 h-3.5" />
              <span className="hidden md:inline">3D Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#3B2219] text-white shadow-xs'
                  : 'text-[#3B2219]/70 hover:text-[#3B2219]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Grid</span>
            </button>
          </div>

          {/* Basket Button */}
          <button
            type="button"
            onClick={onOpenBasket}
            className="bg-[#3D4A2B] hover:bg-[#2F3A20] text-white px-3 sm:px-5 py-2 rounded-full font-geo text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-1.5 sm:gap-2 shadow-xs hover:shadow-md hover:scale-105 active:scale-95 shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Basket</span>
            {cartCount > 0 && (
              <span className="bg-white text-[#3D4A2B] text-[10px] font-black px-1.5 py-0.5 rounded-full font-geo leading-none">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Shortcuts Row: Rendered ONLY in Cold Drinks; completely removed in all other categories */}
      {category === 'Cold Drinks' && (
        <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-3 mb-6 sm:mb-8 no-scrollbar touch-pan-x">
          <span className="font-geo font-extrabold text-[10.5px] sm:text-[11px] uppercase text-[#3B2219]/60 tracking-wider whitespace-nowrap mr-1 flex items-center gap-1.5 shrink-0">
            <Snowflake className="w-3.5 h-3.5 text-[#3D4A2B]" />
            <span className="hidden xs:inline">Shortcuts:</span>
          </span>
          {COLD_DRINK_SHORTCUTS.map((sub) => {
            const isSelected = selectedSubCategory === sub.id;
            const count = getSubcategoryCount(sub.id);
            if (count === 0 && sub.id !== 'all') return null;

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubCategory(sub.id)}
                className={`relative px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-geo text-xs font-extrabold uppercase tracking-wider transition-all duration-200 whitespace-nowrap cursor-pointer flex items-center gap-1.5 sm:gap-2 shadow-2xs shrink-0 ${
                  isSelected
                    ? 'bg-[#3B2219] text-white shadow-sm scale-105 ring-2 ring-[#3B2219]/20'
                    : 'bg-white hover:bg-[#FAF7F2] text-[#3B2219]/80 hover:text-[#3B2219] border border-[#3B2219]/15'
                }`}
              >
                <span>{sub.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-geo font-black transition-colors ${
                    isSelected
                      ? 'bg-white/25 text-white'
                      : 'bg-[#3B2219]/10 text-[#3B2219]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Display: 3D Arc Animated Carousel OR Product Grid */}
      {viewMode === '3d-arc' ? (
        <div className="w-full">
          <ArcCarousel3D
            items={categoryProducts}
            onAddToCart={onAddToCart}
            onSelectItem={onSelectProduct}
            wishlist={wishlist}
            onToggleWishlist={onToggleWishlist}
            recentAddedId={recentAddedId}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <AnimatePresence mode="popLayout">
            {categoryProducts.map((item) => (
              <CoffeeCard
                key={item.id}
                item={item}
                onAddToCart={onAddToCart}
                onSelectProduct={onSelectProduct}
                isWishlisted={wishlist.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                isAddedRecently={recentAddedId === item.id}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};
