import React, { useState, useEffect } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { OlivaLogo } from './OlivaLogo';
import { useCurrency } from '../context/CurrencyContext';

interface HeaderProps {
  cartTotal: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAdmin?: () => void;
  activeNav: string;
  setActiveNav: (nav: string) => void;
  isCategoryView?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  cartTotal,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  activeNav,
  setActiveNav,
  isCategoryView = false,
}) => {
  const { currency, toggleCurrency, formatPrice } = useCurrency();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrolled = window.scrollY > 20;
          setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isDarkTheme = isScrolled || isCategoryView;

  const handleNavClick = (sectionId: string, navName: string) => {
    setActiveNav(navName);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      id="main-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isDarkTheme
          ? 'bg-[#FAF7F2]/95 backdrop-blur-md py-2.5 sm:py-3.5 shadow-xs border-b border-[#3B2219]/10'
          : 'bg-transparent py-3 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-2.5 xs:px-3 sm:px-8 md:px-12 flex items-center justify-between gap-1 sm:gap-4 w-full">
        {/* Left: Brand Logo (clear, sharp, and properly sized) */}
        <div className="flex items-center shrink-0">
          <a
            href="#"
            id="brand-logo"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('hero-section', 'Home');
            }}
            className="group transition-transform hover:scale-105 cursor-pointer flex items-center"
          >
            <OlivaLogo
              size="sm"
              className="h-7 xs:h-7.5 sm:h-11 w-auto max-w-[68px] xs:max-w-[76px] sm:max-w-[180px]"
              alt="Oliva — From Court to Cup"
            />
          </a>
        </div>

        {/* Center: Navigation Links */}
        <nav id="header-nav" className="flex items-center gap-1.5 xs:gap-2.5 sm:gap-8 font-geo text-[10.5px] xs:text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest shrink-0">
          <button
            id="nav-link-home"
            onClick={() => handleNavClick('hero-section', 'Home')}
            className={`hidden xs:inline-block transition-all cursor-pointer relative py-1 sm:py-1.5 ${
              isDarkTheme
                ? activeNav === 'Home'
                  ? 'text-[#3B2219] font-black'
                  : 'text-[#3B2219]/70 hover:text-[#3B2219]'
                : activeNav === 'Home'
                ? 'text-white font-black'
                : 'text-white/80 hover:text-white'
            }`}
            style={{
              textShadow: isDarkTheme ? 'none' : '0 1px 4px rgba(0,0,0,0.3)',
            }}
          >
            Home
            {activeNav === 'Home' && (
              <motion.div
                layoutId="activeNavIndicator"
                className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                  isDarkTheme ? 'bg-[#3B2219]' : 'bg-white'
                }`}
              />
            )}
          </button>
          <button
            id="nav-link-menu"
            onClick={() => handleNavClick('menu-section', 'Menu')}
            className={`transition-all cursor-pointer relative py-1 sm:py-1.5 ${
              isDarkTheme
                ? activeNav === 'Menu'
                  ? 'text-[#3B2219] font-black'
                  : 'text-[#3B2219]/70 hover:text-[#3B2219]'
                : activeNav === 'Menu'
                ? 'text-white font-black'
                : 'text-white/80 hover:text-white'
            }`}
            style={{
              textShadow: isDarkTheme ? 'none' : '0 1px 4px rgba(0,0,0,0.3)',
            }}
          >
            Menu
            {activeNav === 'Menu' && (
              <motion.div
                layoutId="activeNavIndicator"
                className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                  isDarkTheme ? 'bg-[#3B2219]' : 'bg-white'
                }`}
              />
            )}
          </button>
        </nav>

        {/* Right: Actions (Currency Switcher, Wishlist, Cart Total Price) */}
        <div id="header-actions" className="flex items-center gap-1 xs:gap-1.5 sm:gap-2.5 shrink-0">
          {/* Currency Toggle Button (LBP / USD) */}
          <button
            id="header-currency-toggle"
            type="button"
            onClick={toggleCurrency}
            aria-label={`Toggle Currency (Currently ${currency})`}
            title="Switch currency between Lebanese Pound (LBP) and USD (1 USD = 90,000 LBP)"
            className={`h-7.5 sm:h-8.5 px-1.5 sm:px-2.5 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer select-none hover:scale-105 active:scale-95 shrink-0 ${
              isDarkTheme
                ? 'border border-[#3B2219] sm:border-2 text-[#3B2219] bg-[#EFEAE1]/70 hover:bg-[#3B2219] hover:text-white'
                : 'border border-white sm:border-2 text-white bg-white/15 hover:bg-white hover:text-[#3B2219] backdrop-blur-xs'
            }`}
          >
            {/* Compact Mobile Toggle (<sm): Shows active currency + sleek swap arrow */}
            <div className="flex sm:hidden items-center gap-0.5 font-geo font-black text-[10px] leading-none">
              <span>{currency}</span>
              <span className="opacity-40 text-[8px] font-bold">⇄</span>
            </div>

            {/* Desktop Toggle (sm+): Full dual currency switch */}
            <div className="hidden sm:flex items-center gap-1 font-geo font-black text-[11px]">
              <span
                className={`px-1 py-0.5 rounded text-[10px] leading-none transition-all ${
                  currency === 'LBP'
                    ? isDarkTheme
                      ? 'bg-[#3B2219] text-white font-black'
                      : 'bg-white text-[#3B2219] font-black'
                    : 'opacity-65'
                }`}
              >
                LBP
              </span>
              <span className="opacity-40 text-[9px] font-bold">/</span>
              <span
                className={`px-1 py-0.5 rounded text-[10px] leading-none transition-all ${
                  currency === 'USD'
                    ? isDarkTheme
                      ? 'bg-[#3B2219] text-white font-black'
                      : 'bg-white text-[#3B2219] font-black'
                    : 'opacity-65'
                }`}
              >
                USD
              </span>
            </div>
          </button>

          {/* Wishlist Icon */}
          <button
            id="header-wishlist-button"
            onClick={onOpenWishlist}
            aria-label="Wishlist"
            className={`w-7.5 h-7.5 sm:w-8.5 sm:h-8.5 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer relative hover:scale-105 active:scale-95 shrink-0 ${
              isDarkTheme
                ? 'border border-[#3B2219] sm:border-2 text-[#3B2219] bg-[#EFEAE1]/70 hover:bg-[#3B2219] hover:text-white'
                : 'border border-white sm:border-2 text-white hover:bg-white hover:text-[#3B2219]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wishlistCount > 0 ? 'fill-current' : ''}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#A77958] text-white text-[8px] sm:text-[9px] font-bold w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center font-geo leading-none shadow-xs">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Button: Display Shopping Bag + Total Price - Bold, prominent, and guaranteed NEVER cut off */}
          <button
            id="header-cart-button"
            onClick={onOpenCart}
            aria-label={`Shopping Cart Total: ${formatPrice(cartTotal)}`}
            className={`flex items-center justify-center gap-1.5 h-7.5 sm:h-8.5 px-2.5 xs:px-3 sm:px-4 rounded-full text-xs sm:text-xs font-geo font-black tracking-wide sm:tracking-wider transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 shadow-sm shrink-0 whitespace-nowrap min-w-fit text-center ${
              isDarkTheme
                ? 'bg-[#3B2219] text-white hover:bg-[#25150f]'
                : 'bg-white text-[#3B2219] hover:bg-white/90 shadow-[0_2px_10px_rgba(0,0,0,0.2)]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 opacity-90 shrink-0" />
            <span className="leading-none text-xs sm:text-xs font-black">{formatPrice(cartTotal)}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
