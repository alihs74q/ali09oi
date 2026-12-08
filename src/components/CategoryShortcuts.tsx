import React from 'react';
import { MainCategory } from '../types';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import coldDrinksImage from '../assets/images/regenerated_image_1788363461024.webp';
import hotDrinksImage from '../assets/images/regenerated_image_1788363460651.webp';
import dessertsImage from '../assets/images/regenerated_image_1788363460043.webp';
import sandwichesImage from '../assets/images/regenerated_image_1788363458866.webp';
import yogurtShortcutImage from '../assets/images/regenerated_image_1788362404252.webp';
import shishaImage from '../assets/images/regenerated_image_1788363459467.png';

interface CategoryShortcutItem {
  id: MainCategory;
  name: string;
  subtitle: string;
  badge: string;
  count: number;
  themeColor: string;
  bgColor: string;
  activeBorder: string;
  image: string;
}

const CATEGORY_SHORTCUTS: CategoryShortcutItem[] = [
  {
    id: 'Cold Drinks',
    name: 'Cold Drinks',
    subtitle: 'Chilled & Refreshing',
    badge: 'Explore',
    count: 26,
    themeColor: '#2B6E6A',
    bgColor: 'from-[#EAF5F4] to-[#D5EAE8]',
    activeBorder: '#2B6E6A',
    image: coldDrinksImage,
  },
  {
    id: 'Hot Drinks',
    name: 'Hot Drinks',
    subtitle: 'Warm & Aromatic',
    badge: 'Explore',
    count: 7,
    themeColor: '#9C6234',
    bgColor: 'from-[#FBF2E9] to-[#F1E0CE]',
    activeBorder: '#9C6234',
    image: hotDrinksImage,
  },
  {
    id: 'Desserts',
    name: 'Desserts',
    subtitle: 'Sweet Indulgence',
    badge: 'Explore',
    count: 8,
    themeColor: '#B04A26',
    bgColor: 'from-[#FDF2EC] to-[#F8DED2]',
    activeBorder: '#B04A26',
    image: dessertsImage,
  },
  {
    id: 'Sandwiches',
    name: 'Sandwiches',
    subtitle: 'Fresh & Delicious',
    badge: 'Explore',
    count: 4,
    themeColor: '#C2410C',
    bgColor: 'from-[#FFF4ED] to-[#FFE2D1]',
    activeBorder: '#C2410C',
    image: sandwichesImage,
  },
  {
    id: 'Yogurt',
    name: 'Yogurt',
    subtitle: 'Creamy & Refreshing',
    badge: 'Explore',
    count: 2,
    themeColor: '#E11D48',
    bgColor: 'from-[#FFF1F2] to-[#FFE0E6]',
    activeBorder: '#E11D48',
    image: yogurtShortcutImage,
  },
  {
    id: 'Shisha',
    name: 'Shisha',
    subtitle: 'Premium Flavors',
    badge: 'Explore',
    count: 4,
    themeColor: '#7C3AED',
    bgColor: 'from-[#F5F0FF] to-[#E9DEFF]',
    activeBorder: '#7C3AED',
    image: shishaImage,
  },
];

interface CategoryShortcutsProps {
  activeCategory: MainCategory;
  onSelectCategory: (category: MainCategory) => void;
}

export const CategoryShortcuts: React.FC<CategoryShortcutsProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  return (
    <div className="w-full mb-8">
      {/* Responsive Grid: 2 columns on mobile, 3 columns on tablet, 6 columns on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {CATEGORY_SHORTCUTS.map((item) => {
          const isActive = activeCategory === item.id;

          return (
            <motion.button
              key={item.id}
              type="button"
              id={`shortcut-${item.id.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              onClick={() => onSelectCategory(item.id)}
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className={`relative text-left p-3.5 sm:p-4 rounded-2xl flex flex-col justify-between overflow-hidden transition-all duration-300 cursor-pointer select-none group min-h-[200px] sm:min-h-[220px] ${
                isActive
                  ? 'bg-gradient-to-b ' + item.bgColor + ' border-2 shadow-lg ring-2 ring-white/80'
                  : 'bg-[#FAF7F2] hover:bg-[#F5EFE6] border border-[#3B2219]/12 shadow-2xs hover:shadow-md'
              }`}
              style={{
                borderColor: isActive ? item.activeBorder : undefined,
                boxShadow: isActive ? `0 12px 24px -6px ${item.themeColor}35` : undefined,
              }}
            >
              {/* Active Ambient Glow */}
              {isActive && (
                <div 
                  className="absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl opacity-40 pointer-events-none"
                  style={{ backgroundColor: item.themeColor }}
                />
              )}

              {/* Card Center: Real Product Image */}
              <div className="my-2 h-24 sm:h-28 flex items-center justify-center relative z-10 group-hover:scale-108 transition-transform duration-300">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-full w-auto max-w-[120px] object-contain drop-shadow-[0_8px_16px_rgba(40,20,10,0.22)]"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Card Bottom: Names, Subtitle & Explore Action */}
              <div className="w-full z-10 pt-1">
                <h4 className="font-geo font-black text-sm sm:text-base text-[#3B2219] uppercase tracking-tight leading-tight line-clamp-1">
                  {item.name}
                </h4>

                <p className="text-[11px] text-[#3B2219]/70 font-geo font-semibold line-clamp-1 mt-0.5">
                  {item.subtitle}
                </p>

                {/* Explore Pill Button */}
                <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#3B2219]/10">
                  <span className="font-geo font-extrabold text-[11px] uppercase tracking-wider text-[#3D4A2B] group-hover:text-[#2A341D] flex items-center gap-1">
                    {item.badge}
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>

              {/* Bottom Active Indicator Bar */}
              {isActive && (
                <motion.div 
                  layoutId="active-category-indicator"
                  className="absolute bottom-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: item.themeColor }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
