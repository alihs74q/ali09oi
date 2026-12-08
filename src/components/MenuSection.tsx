import React from 'react';
import { MainCategory } from '../types';
import { CategoryShortcuts } from './CategoryShortcuts';
import { ShoppingBag, ArrowRight } from 'lucide-react';

interface MenuSectionProps {
  onSelectCategory: (category: MainCategory) => void;
  onOpenBasket: () => void;
  cartCount: number;
}

export const MenuSection: React.FC<MenuSectionProps> = ({
  onSelectCategory,
  onOpenBasket,
  cartCount,
}) => {
  return (
    <section
      id="menu-section"
      className="w-full max-w-7xl mx-auto px-4 sm:px-8 md:px-12 py-12 sm:py-20"
    >
      {/* Top Header: Brand "OUR" Heading + Cursive "menu" + Olive Basket Button */}
      <div className="flex flex-row items-end justify-between mb-8 sm:mb-10">
        {/* Left: Bold OUR + Italian cursive menu */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h2
              id="menu-header-title"
              className="font-geo font-black text-4xl sm:text-5xl md:text-6xl text-[#3B2219] tracking-tight leading-none uppercase"
            >
              Our
            </h2>
          </div>
          <span
            id="menu-header-subtitle"
            className="font-script text-4xl sm:text-5xl md:text-6xl text-[#3D4A2B] -mt-2 sm:-mt-3 pl-1 sm:pl-2 select-none italic"
          >
            menu
          </span>
        </div>

        {/* Right: "my basket" Olive Green Pill Button */}
        <button
          type="button"
          id="menu-my-basket-button"
          onClick={onOpenBasket}
          className="bg-[#3D4A2B] hover:bg-[#2F3A20] text-white px-5 sm:px-6 py-2.5 rounded-full font-geo text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 shadow-xs hover:shadow-md hover:scale-105 active:scale-95"
        >
          <ShoppingBag className="w-4 h-4 sm:w-5 h-5" />
          <span>my basket</span>
          {cartCount > 0 && (
            <span className="bg-white text-[#3D4A2B] text-[10px] font-black px-2 py-0.5 rounded-full ml-0.5 font-geo">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* 3D Animated Friendly Category Shortcuts Grid */}
      <CategoryShortcuts
        activeCategory={null as any}
        onSelectCategory={onSelectCategory}
      />
    </section>
  );
};
