/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CoffeeItem, CartItem, MainCategory } from './types';
import { ProductProvider, useProducts } from './context/ProductContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { LikesProvider, useLikes } from './context/LikesContext';
import { ChillMoodProvider } from './context/ChillMoodContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { TopSellSection } from './components/TopSellSection';
import { FavoritesSection } from './components/FavoritesSection';
import { MenuSection } from './components/MenuSection';
import { CategoryProductView } from './components/CategoryProductView';
import { PromotionalBanner } from './components/PromotionalBanner';
import { Footer } from './components/Footer';
import { AnimatePresence } from 'motion/react';

// Lazy-loaded drawers and admin modal to drastically cut initial JS payload on mobile
const CartDrawer = React.lazy(() => import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })));
const WishlistModal = React.lazy(() => import('./components/WishlistModal').then((m) => ({ default: m.WishlistModal })));
const ProductAnatomyModal = React.lazy(() => import('./components/ProductAnatomyModal').then((m) => ({ default: m.ProductAnatomyModal })));
const AdminDashboardModal = React.lazy(() => import('./components/admin/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal })));

function AppContent() {
  const { products } = useProducts();
  const { userLikedIds: wishlist, toggleLike: handleToggleWishlist } = useLikes();

  const CART_STORAGE_KEY = 'oliva_cart_items_v1';

  // For a new visitor, cart is empty (0). If returned user, restore saved items.
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load cart from localStorage', e);
    }
    return [];
  });

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (e) {
      console.warn('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState<boolean>(false);
  
  // URL-driven Admin routing: typing /admin in the URL opens the admin page
  const checkIsAdminPath = () => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const hash = window.location.hash.toLowerCase().replace(/\/+$/, '');
    return (
      path === '/admin' ||
      path.endsWith('/admin') ||
      hash === '#admin' ||
      hash === '#/admin' ||
      window.location.search.includes('admin')
    );
  };

  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(() => checkIsAdminPath());
  const [activeNav, setActiveNav] = useState<string>('Home');
  const [recentAddedId, setRecentAddedId] = useState<string | null>(null);
  
  // Active Category View state: null = Main Home Overview, or specific MainCategory
  const [selectedCategory, setSelectedCategory] = useState<MainCategory | null>(null);
  const [selectedProductForModal, setSelectedProductForModal] = useState<CoffeeItem | null>(null);

  // Sync URL changes with Admin Page
  useEffect(() => {
    const handleUrlChange = () => {
      setIsAdminOpen(checkIsAdminPath());
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  const handleCloseAdmin = () => {
    setIsAdminOpen(false);
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
      const hash = window.location.hash.toLowerCase();
      if (path === '/admin' || path.endsWith('/admin') || hash === '#admin' || hash === '#/admin') {
        window.history.pushState(null, '', '/');
      }
    }
  };

  // Cart operations
  const handleAddToCart = (coffee: CoffeeItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.coffee.id === coffee.id);
      if (existing) {
        return prev.map((item) =>
          item.coffee.id === coffee.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { coffee, quantity: 1 }];
    });

    setRecentAddedId(coffee.id);
    setTimeout(() => {
      setRecentAddedId((current) => (current === coffee.id ? null : current));
    }, 1500);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.coffee.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.coffee.id !== id));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.coffee.price * item.quantity, 0);

  const handleCategorySelect = (category: MainCategory) => {
    setSelectedCategory(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToMain = () => {
    setSelectedCategory(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (nav: string) => {
    setActiveNav(nav);
    if (nav === 'Home') {
      setSelectedCategory(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3B2219] flex flex-col font-sans selection:bg-[#A77958]/20 selection:text-[#3B2219]">
      {/* Header */}
      <Header
        cartTotal={cartTotal}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        activeNav={activeNav}
        setActiveNav={handleNavClick}
        isCategoryView={!!selectedCategory}
      />

      {/* Main Single Page Sections */}
      <main className="flex-1 w-full pt-16 sm:pt-20">
        <AnimatePresence mode="wait">
          {selectedCategory ? (
            /* Dedicated Category Product Page */
            <CategoryProductView
              key={`category-${selectedCategory}`}
              category={selectedCategory}
              onBack={handleBackToMain}
              onSelectOtherCategory={(cat) => setSelectedCategory(cat)}
              onAddToCart={handleAddToCart}
              onSelectProduct={(item) => setSelectedProductForModal(item)}
              onOpenBasket={() => setIsCartOpen(true)}
              cartCount={totalCartCount}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              recentAddedId={recentAddedId}
            />
          ) : (
            /* Main Web Home Overview */
            <div key="home-view">
              {/* Hero Section */}
              <HeroSection />

              {/* Top Sell Section (Above Favorites, Top 4 Most-Liked, Non-Swiping Grid) */}
              <TopSellSection
                onAddToCart={handleAddToCart}
                onSelectProduct={(item) => setSelectedProductForModal(item)}
                recentAddedId={recentAddedId}
              />

              {/* Favorites & Random Choice Section (Under Top Sell, Above Menu Drinks) */}
              <FavoritesSection
                wishlistIds={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onSelectProduct={(item) => setSelectedProductForModal(item)}
                recentAddedId={recentAddedId}
              />

              {/* Menu Category Selection */}
              <MenuSection
                onSelectCategory={handleCategorySelect}
                onOpenBasket={() => setIsCartOpen(true)}
                cartCount={totalCartCount}
              />

              {/* Promotional Banner */}
              <PromotionalBanner 
                onAddToCart={handleAddToCart}
                onSelectProduct={(item) => setSelectedProductForModal(item)}
              />
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <Footer />

      {/* Modals & Slide-over Drawers with Lazy Suspense */}
      <React.Suspense fallback={null}>
        {selectedProductForModal && (
          <ProductAnatomyModal
            isOpen={Boolean(selectedProductForModal)}
            item={selectedProductForModal}
            onClose={() => setSelectedProductForModal(null)}
            onAddToCart={handleAddToCart}
            isWishlisted={wishlist.includes(selectedProductForModal.id)}
            onToggleWishlist={handleToggleWishlist}
            isAddedRecently={recentAddedId === selectedProductForModal.id}
          />
        )}

        {isCartOpen && (
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
          />
        )}

        {isWishlistOpen && (
          <WishlistModal
            isOpen={isWishlistOpen}
            onClose={() => setIsWishlistOpen(false)}
            wishlistIds={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
          />
        )}

        {isAdminOpen && (
          <AdminDashboardModal
            isOpen={isAdminOpen}
            onClose={handleCloseAdmin}
            onSelectProductForPreview={(item) => setSelectedProductForModal(item)}
          />
        )}
      </React.Suspense>
    </div>
  );
}

export default function App() {
  return (
    <CurrencyProvider>
      <AdminAuthProvider>
        <ProductProvider>
          <LikesProvider>
            <ChillMoodProvider>
              <AppContent />
            </ChillMoodProvider>
          </LikesProvider>
        </ProductProvider>
      </AdminAuthProvider>
    </CurrencyProvider>
  );
}
