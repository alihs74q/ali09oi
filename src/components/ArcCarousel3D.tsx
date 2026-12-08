import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CoffeeItem } from '../types';
import { ProductImage } from './ProductImage';
import { useCurrency } from '../context/CurrencyContext';
import { 
  Heart, 
  ShoppingBag, 
  ChevronUp, 
  ChevronDown, 
  Check 
} from 'lucide-react';

interface ArcCarousel3DProps {
  items: CoffeeItem[];
  onAddToCart: (item: CoffeeItem) => void;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onSelectItem?: (item: CoffeeItem) => void;
  recentAddedId: string | null;
}

// Smart categorization helper to display dynamic category/subcategory titles matching Oliva's DNA
function getProductCategoryDisplay(item?: CoffeeItem): {
  title: string;
  tagline: string;
  italian: string;
} {
  if (!item) {
    return {
      title: 'SPECIALTY MENU',
      tagline: 'From Court to Cup',
      italian: 'Selezione Speciale',
    };
  }

  const nameLower = item.name.toLowerCase();

  // 1. Frappés (e.g. Toffee Nut Frappe, Vanilla Frappe, Caramel Frappe, Mocha Frappe, Oliva Frappe)
  if (nameLower.includes('frappe') || nameLower.includes('frappé')) {
    return {
      title: 'FRAPPÉ',
      tagline: 'Chilled Blended Coffee',
      italian: item.italianSubCategory || 'Caffè Frappé Ghiacciato',
    };
  }

  // 2. Milkshakes & Shakes (e.g. Oreo Milkshake, Lotus Milkshake, Strawberry Shake)
  if (nameLower.includes('shake') || nameLower.includes('milkshake')) {
    return {
      title: 'MILKSHAKE',
      tagline: 'Rich & Creamy Artisan Blend',
      italian: item.italianSubCategory || 'Frullato Artigianale',
    };
  }

  // 3. Smoothies
  if (nameLower.includes('smoothie')) {
    return {
      title: 'SMOOTHIE',
      tagline: '100% Real Chilled Fruit',
      italian: item.italianSubCategory || 'Spremuta & Frullato',
    };
  }

  // 4. Mojitos & Sparkling Refreshers
  if (nameLower.includes('mojito') || nameLower.includes('refresher') || nameLower.includes('lemonade')) {
    return {
      title: 'REFRESHER',
      tagline: 'Crisp Sparkling Infusion',
      italian: item.italianSubCategory || 'Bevanda Rinfrescante',
    };
  }

  // 5. Iced Lattes & Chilled Espresso
  if (nameLower.includes('spanish latte') || (nameLower.includes('iced') && nameLower.includes('latte'))) {
    return {
      title: 'ICED LATTE',
      tagline: 'Chilled Espresso & Silky Milk',
      italian: item.italianSubCategory || 'Caffè Latte Freddo',
    };
  }
  if (nameLower.includes('cold brew') || nameLower.includes('iced americano')) {
    return {
      title: 'COLD BREW',
      tagline: 'Slow-Steeped Specialty Roast',
      italian: item.italianSubCategory || 'Caffè Estratto a Freddo',
    };
  }
  if (nameLower.includes('iced')) {
    return {
      title: 'ICED COFFEE',
      tagline: 'Craft Chilled Brew',
      italian: item.italianSubCategory || 'Caffè Ghiacciato',
    };
  }

  // 6. Hot Beverages
  if (item.category === 'Hot Drinks') {
    if (nameLower.includes('cappuccino')) {
      return {
        title: 'CAPPUCCINO',
        tagline: 'Silky Microfoam & Rich Roast',
        italian: 'Cappuccino Italiano Tradizionale',
      };
    }
    if (nameLower.includes('latte') || nameLower.includes('flat white') || nameLower.includes('cortado')) {
      return {
        title: 'HOT LATTE',
        tagline: 'Steamed Velvet Milk & Espresso',
        italian: 'Caffè Latte Artigianale',
      };
    }
    if (nameLower.includes('espresso') || nameLower.includes('americano') || nameLower.includes('ristretto')) {
      return {
        title: 'ESPRESSO',
        tagline: 'Single Origin Signature Extraction',
        italian: 'Espresso Tradizionale',
      };
    }
    if (nameLower.includes('tea') || nameLower.includes('chocolate') || nameLower.includes('cocoa') || nameLower.includes('chai')) {
      return {
        title: 'TEA & COCOA',
        tagline: 'Artisan Loose Leaf & Hot Chocolate',
        italian: 'Infusi & Cioccolata Calda',
      };
    }
  }

  // 7. Desserts
  if (item.category === 'Desserts') {
    if (nameLower.includes('cheesecake')) {
      return {
        title: 'CHEESECAKE',
        tagline: 'Handcrafted Bakery Slice',
        italian: 'Cheesecake Tradizionale',
      };
    }
    if (nameLower.includes('cake') || nameLower.includes('tart') || nameLower.includes('brownie') || nameLower.includes('tiramisu')) {
      return {
        title: 'ARTISAN CAKE',
        tagline: 'Fresh Patisserie Creation',
        italian: 'Pasticceria Artigianale',
      };
    }
    if (nameLower.includes('croissant') || nameLower.includes('muffin') || nameLower.includes('danish') || nameLower.includes('pastry')) {
      return {
        title: 'PASTRY & BAKERY',
        tagline: 'Baked Fresh Daily',
        italian: 'Pasticceria da Forno',
      };
    }
  }

  // 8. Sandwiches & Savory
  if (item.category === 'Sandwiches') {
    if (nameLower.includes('panini') || nameLower.includes('toast') || nameLower.includes('sandwich')) {
      return {
        title: 'GOURMET PANINI',
        tagline: 'Warm Pressed Artisan Sourdough',
        italian: 'Panino Caldo Croccante',
      };
    }
    if (nameLower.includes('focaccia')) {
      return {
        title: 'RUSTIC FOCACCIA',
        tagline: 'Stone-Baked Herb Bread',
        italian: 'Focaccia Ligure',
      };
    }
    if (nameLower.includes('salad') || nameLower.includes('bowl')) {
      return {
        title: 'FRESH SALAD',
        tagline: 'Crisp Seasonal Greens',
        italian: 'Insalata Fresca',
      };
    }
  }

  // 9. Greek Yogurt
  if (item.category === 'Yogurt' || nameLower.includes('yogurt')) {
    return {
      title: 'GREEK YOGURT',
      tagline: 'Protein-Packed Chilled Bowl',
      italian: 'Bowl di Yogurt Greco',
    };
  }

  // 10. Shisha
  if (item.category === 'Shisha') {
    return {
      title: 'SHISHA LOUNGE',
      tagline: 'Premium Tobacco & Exotic Blends',
      italian: 'Miscele Pregiate da Salotto',
    };
  }

  return {
    title: item.category.toUpperCase(),
    tagline: 'Oliva Signature Selection',
    italian: item.italianSubCategory || item.category,
  };
}

export const ArcCarousel3D: React.FC<ArcCarousel3DProps> = ({
  items,
  onAddToCart,
  wishlist,
  onToggleWishlist,
  onSelectItem,
  recentAddedId,
}) => {
  const { formatPrice } = useCurrency();
  const total = items.length;
  const [activeRoundedIndex, setActiveRoundedIndex] = useState(0);
  const [currentPos, setCurrentPos] = useState(0);

  // Physics animation state refs
  const posRef = useRef(0);
  const velocityRef = useRef(0);
  const targetPosRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);
  const isSwipingRef = useRef(false);
  const pointerStartRef = useRef({ x: 0, y: 0, time: 0, startPos: 0 });
  const velocityHistoryRef = useRef<Array<{ y: number; time: number }>>([]);
  const lastWheelTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastRenderedPosRef = useRef(0);

  // Ensure active index is within bounds if items change
  useEffect(() => {
    if (total > 0 && activeRoundedIndex >= total) {
      const clamped = Math.max(0, total - 1);
      posRef.current = clamped;
      targetPosRef.current = clamped;
      setActiveRoundedIndex(clamped);
      setCurrentPos(clamped);
    }
  }, [total, activeRoundedIndex]);

  // Main Physics Engine rAF Loop with Intersection Observer for 60fps & 0-overhead on Mobile
  useEffect(() => {
    let lastTime = performance.now();
    let isVisible = false;

    const tick = (now: number) => {
      if (!isVisible || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) {
        animFrameRef.current = 0;
        return;
      }

      animFrameRef.current = requestAnimationFrame(tick);

      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      if (!isSwipingRef.current) {
        if (targetPosRef.current !== null) {
          // Smooth exponential critically-damped spring (Apple/Lenis feel):
          // Fast initial response, silky deceleration, settles in ~250ms with zero oscillation
          const dist = targetPosRef.current - posRef.current;
          const factor = 1 - Math.exp(-14 * dt);
          posRef.current += dist * factor;

          if (Math.abs(dist) < 0.001) {
            posRef.current = targetPosRef.current;
            targetPosRef.current = null;
            velocityRef.current = 0;
          }
        } else {
          // Idle settle cleanly on nearest integer index
          const nearest = Math.round(posRef.current);
          if (Math.abs(posRef.current - nearest) > 0.001) {
            targetPosRef.current = nearest;
          }
        }
      }

      // Update position state for 3D rendering only when position has meaningfully shifted
      if (Math.abs(posRef.current - lastRenderedPosRef.current) > 0.0002) {
        lastRenderedPosRef.current = posRef.current;
        setCurrentPos(posRef.current);
      }

      // Keep active index in sync for category metadata
      if (total > 0) {
        const roundedIdx = ((Math.round(posRef.current) % total) + total) % total;
        setActiveRoundedIndex((prev) => (prev !== roundedIdx ? roundedIdx : prev));
      }
    };

    const startLoop = () => {
      if (!isVisible || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      lastTime = performance.now();
      animFrameRef.current = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = 0;
      }
    };

    const container = containerRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05, rootMargin: '100px 0px' }
    );
    if (container) observer.observe(container);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [total]);

  // Instantly brake and freeze carousel at its exact current position
  const haltMotionImmediately = useCallback(() => {
    velocityRef.current = 0;
    targetPosRef.current = null;
    lastRenderedPosRef.current = posRef.current;
    setCurrentPos(posRef.current);
  }, []);

  // Instantly toggle wishlist even during active motion or swiping
  const handleHeartPress = (e: React.SyntheticEvent, itemId: string) => {
    e.stopPropagation();
    haltMotionImmediately();
    onToggleWishlist(itemId);
  };

  // Instantly add to cart even during active motion or swiping
  const handleAddToCartPress = (e: React.SyntheticEvent, item: CoffeeItem) => {
    e.stopPropagation();
    haltMotionImmediately();
    onAddToCart(item);
  };

  // Instantly select product card (open anatomy modal) and smoothly center it
  const handleSelectProductPress = (e: React.SyntheticEvent, item: CoffeeItem, targetIndex: number) => {
    e.stopPropagation();
    if (isSwipingRef.current) return;

    haltMotionImmediately();
    targetPosRef.current = targetIndex;

    if (onSelectItem) {
      onSelectItem(item);
    }
  };

  // Smooth spin step buttons (advances by exactly 1 item)
  const spinBy = useCallback((delta: number) => {
    haltMotionImmediately();
    const base = targetPosRef.current !== null ? targetPosRef.current : Math.round(posRef.current);
    targetPosRef.current = base + delta;
    velocityRef.current = 0;
  }, [haltMotionImmediately]);

  const handlePrev = useCallback(() => spinBy(-1), [spinBy]);
  const handleNext = useCallback(() => spinBy(1), [spinBy]);

  // Keyboard navigation (ArrowUp / ArrowDown / ArrowLeft / ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext]);

  // Mouse wheel navigation for smooth desktop feed
  const handleWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 16) return;
    const now = performance.now();
    if (now - lastWheelTimeRef.current < 260) return;
    lastWheelTimeRef.current = now;
    if (e.deltaY > 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  // Pointer Event Handlers for Vertical TikTok Swiping & Mouse Dragging
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // 1. INSTANT HALT on ANY touch!
    haltMotionImmediately();

    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) {
      isPointerDownRef.current = false;
      isSwipingRef.current = false;
      return;
    }

    isPointerDownRef.current = true;
    isSwipingRef.current = false;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      startPos: posRef.current,
    };
    velocityHistoryRef.current = [{ y: e.clientY, time: performance.now() }];
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPointerDownRef.current) return;

    const dy = e.clientY - pointerStartRef.current.y;

    if (!isSwipingRef.current) {
      // Threshold to engage vertical swiping
      if (Math.abs(dy) > 10) {
        isSwipingRef.current = true;
      }
    }

    if (isSwipingRef.current) {
      const now = performance.now();
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
      // Controlled, smooth 1:1 finger tracking in vertical axis
      const sensitivity = isMobile ? 240 : 280;
      // Swiping finger UP (dy < 0): moves forward to next product (posRef increases)
      // Swiping finger DOWN (dy > 0): moves backward to previous product (posRef decreases)
      posRef.current = pointerStartRef.current.startPos - dy / sensitivity;

      const history = velocityHistoryRef.current;
      history.push({ y: e.clientY, time: now });
      while (history.length > 3 && now - history[0].time > 100) {
        history.shift();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    if (!isSwipingRef.current) {
      // Tap on stage without dragging: settle cleanly
      targetPosRef.current = Math.round(posRef.current);
      velocityRef.current = 0;
      return;
    }

    isSwipingRef.current = false;

    // Swiped / flicked gesture:
    const history = velocityHistoryRef.current;
    let itemsDelta = 0;

    if (history.length >= 2) {
      const oldest = history[0];
      const latest = history[history.length - 1];
      const timeDelta = (latest.time - oldest.time) / 1000;
      if (timeDelta > 0.01) {
        const pyDelta = latest.y - oldest.y;
        const pySpeed = pyDelta / timeDelta;
        // Flick threshold (> 160px/s)
        // Swiping UP: pyDelta < 0 => pySpeed < 0 => itemsDelta = +1 (next item)
        // Swiping DOWN: pyDelta > 0 => pySpeed > 0 => itemsDelta = -1 (prev item)
        if (Math.abs(pySpeed) > 160) {
          itemsDelta = pySpeed < 0 ? 1 : -1;
        }
      }
    }

    if (itemsDelta === 0) {
      const diff = posRef.current - pointerStartRef.current.startPos;
      if (Math.abs(diff) > 0.24) {
        itemsDelta = diff > 0 ? 1 : -1;
      }
    }

    // Limit delta to 1 item per swipe so it stays measured and calm like TikTok
    targetPosRef.current = Math.round(pointerStartRef.current.startPos + itemsDelta);
    velocityRef.current = 0;
  };

  if (!items || items.length === 0) return null;

  const currentItem = items[activeRoundedIndex] || items[0];
  const activeCategoryMeta = getProductCategoryDisplay(currentItem);

  return (
    <div className="w-full flex flex-col items-center select-none">
      {/* Dynamic Animated Category / Subcategory Title matching Website DNA */}
      <div className="w-full flex flex-col items-center justify-center text-center pt-1 pb-3 min-h-[70px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategoryMeta.title}
            initial={{ opacity: 0, y: -10, scale: 0.96, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 10, scale: 0.96, filter: 'blur(4px)' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center justify-center"
          >
            {/* Top Micro-Tagline & Flanking Aesthetic Lines */}
            <div className="flex items-center gap-2 mb-1">
              <span className="w-4 sm:w-6 h-[1.5px] bg-[#3B2219]/25 rounded-full" />
              <span className="font-geo font-extrabold text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#3D4A2B]">
                {activeCategoryMeta.tagline}
              </span>
              <span className="w-4 sm:w-6 h-[1.5px] bg-[#3B2219]/25 rounded-full" />
            </div>

            {/* Bold Headline Category Name */}
            <h2 className="font-geo font-black text-2xl sm:text-3xl md:text-4xl text-[#3B2219] tracking-[0.22em] sm:tracking-[0.25em] uppercase leading-tight drop-shadow-xs">
              {activeCategoryMeta.title}
            </h2>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 3D Vertical TikTok-Style Swiping Arc Stage Container */}
      <div 
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="w-full relative h-[620px] sm:h-[680px] md:h-[720px] flex items-center justify-center overflow-hidden [perspective:1400px] cursor-grab active:cursor-grabbing touch-none select-none"
      >
        {/* Render Carousel Items on Vertical 3D Arc Cylinder */}
        <div className="w-full h-full flex items-center justify-center relative [transform-style:preserve-3d]">
          {items.map((item, index) => {
            // Compute continuous floating offset relative to current wheel rotation
            let diff = (index - currentPos) % total;
            if (diff > total / 2) diff -= total;
            if (diff < -total / 2) diff += total;

            const isVisible = Math.abs(diff) <= 1.35;
            if (!isVisible) return null;

            const isCenter = Math.abs(diff) < 0.45;
            const isJustAdded = recentAddedId === item.id;
            const isWishlisted = wishlist.includes(item.id);

            // Clean, non-overlapping vertical arc spacing: top and bottom products sit in clear view
            const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
            const stepY = isMobile ? 265 : 295;
            const y = diff * stepY;
            const x = 0;
            const z = -Math.abs(diff) * (isMobile ? 55 : 75);
            const rotateX = -diff * (isMobile ? 12 : 10);
            const scale = Math.max(0.78, 1 - Math.abs(diff) * (isMobile ? 0.20 : 0.18));
            // 100% Solid opacity for all displayed cards - ZERO see-through transparency
            const opacity = Math.abs(diff) <= 1.15 ? 1 : Math.max(0, 1 - (Math.abs(diff) - 1.15) * 4);
            const zIndex = 50 - Math.round(Math.abs(diff) * 20);

            const targetSnapIndex = Math.round(posRef.current + diff);

            return (
              <div
                key={item.id}
                style={{
                  transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rotateX}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  pointerEvents: isVisible ? 'auto' : 'none',
                  transformStyle: 'preserve-3d',
                  willChange: 'transform, opacity',
                }}
                onPointerDown={() => {
                  haltMotionImmediately();
                }}
                onClick={(e) => {
                  handleSelectProductPress(e, item, targetSnapIndex);
                }}
                className={`absolute w-[255px] sm:w-[285px] md:w-[305px] h-[315px] sm:h-[345px] md:h-[360px] rounded-3xl p-3.5 sm:p-4 flex flex-col justify-between bg-[#FAF7F2] border border-[#3B2219]/12 select-none cursor-pointer transition-shadow duration-200 ${
                  isCenter
                    ? 'shadow-2xl ring-2 ring-[#3D4A2B]/20'
                    : 'shadow-lg hover:shadow-xl'
                }`}
              >
                {/* Wishlist Heart Button on Top Right (Disabled for Shisha) */}
                {item.category !== 'Shisha' && (
                  <div className="absolute top-3 right-3 z-30">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        haltMotionImmediately();
                      }}
                      onClick={(e) => {
                        handleHeartPress(e, item.id);
                      }}
                      className={`w-9 h-9 sm:w-10 sm:h-10 min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer shadow-sm border touch-action-manipulation ${
                        isWishlisted
                          ? 'bg-white text-rose-600 border-rose-200 scale-105 shadow-md'
                          : 'bg-white/95 hover:bg-white text-rose-500/80 hover:text-rose-600 border-white/80'
                      }`}
                      title="Bookmark to wishlist"
                    >
                      <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : 'fill-rose-500/20 text-rose-500'}`} />
                    </button>
                  </div>
                )}

                {/* Floating Drink Image in Mid-Air */}
                <div 
                  className="relative flex-1 flex flex-col items-center justify-center my-0.5 group pointer-events-none"
                >
                  <div className="relative w-full h-full flex flex-col items-center justify-center transition-transform duration-300">
                    <ProductImage item={item} size={isCenter ? "md" : "sm"} />
                  </div>
                </div>

                {/* Solid Opaque Card for Name, Price & TO CART Button - Real Design */}
                <div 
                  className="z-20 w-full bg-[#EFEAE1] rounded-2xl sm:rounded-3xl p-3 sm:p-3.5 border border-[#3B2219]/10 shadow-sm"
                >
                  {/* Product Name */}
                  <div className="min-h-[2.25rem] sm:min-h-[2.6rem] flex items-center mb-1.5 sm:mb-2">
                    <h4 
                      className="w-full font-geo font-black text-xs sm:text-sm md:text-base text-[#3B2219] leading-snug line-clamp-2 tracking-tight hover:text-[#3D4A2B] transition-colors"
                      title={item.name}
                    >
                      {item.name}
                    </h4>
                  </div>

                  {/* Price & To Cart Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1">
                      <span className="font-geo text-sm sm:text-base md:text-lg font-black text-[#3B2219] whitespace-nowrap">
                        {formatPrice(item.price)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        haltMotionImmediately();
                      }}
                      onClick={(e) => {
                        handleAddToCartPress(e, item);
                      }}
                      className={`min-h-[38px] sm:min-h-[42px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-geo text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer shadow-xs active:scale-95 shrink-0 touch-action-manipulation ${
                        isJustAdded
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#3D4A2B] hover:bg-[#2F3A20] text-white hover:shadow-md'
                      }`}
                    >
                      {isJustAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                          <span>ADDED</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span>TO CART</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Left Simple Arrow: UP (Previous Product / Swipe Down) */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            haltMotionImmediately();
          }}
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          aria-label="Previous product (Up)"
          title="Previous (Up)"
          className="absolute left-2 sm:left-4 md:left-8 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-white text-[#3B2219] border border-[#3B2219]/15 shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 z-40 cursor-pointer backdrop-blur-xs touch-action-manipulation"
        >
          <ChevronUp className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.4]" />
        </button>

        {/* Right Simple Arrow: DOWN (Next Product / Swipe Up) */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            haltMotionImmediately();
          }}
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          aria-label="Next product (Down)"
          title="Next (Down)"
          className="absolute right-2 sm:right-4 md:right-8 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-white text-[#3B2219] border border-[#3B2219]/15 shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-90 z-40 cursor-pointer backdrop-blur-xs touch-action-manipulation"
        >
          <ChevronDown className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.4]" />
        </button>
      </div>

      {/* Bottom Navigation Dots & Numeric Progress */}
      <div className="flex flex-col items-center justify-center gap-1.5 mt-3 w-full px-4">
        {/* Dynamic Pagination Dots Indicator */}
        <div className="flex items-center justify-center gap-1 overflow-x-auto max-w-[260px] sm:max-w-none no-scrollbar py-1">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                haltMotionImmediately();
              }}
              onClick={() => {
                haltMotionImmediately();
                targetPosRef.current = i;
              }}
              aria-label={`Jump to item ${i + 1}`}
              className="p-2 flex items-center justify-center cursor-pointer touch-action-manipulation shrink-0"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-300 ${
                  i === activeRoundedIndex
                    ? 'w-6 sm:w-7 bg-[#3D4A2B]'
                    : 'w-2 bg-[#3B2219]/25 hover:bg-[#3B2219]/45'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Counter Badge */}
        <div className="text-[11px] font-geo font-bold text-[#3B2219]/50 tracking-wider">
          <span className="text-[#3D4A2B] font-black">{String(activeRoundedIndex + 1).padStart(2, '0')}</span>
          <span className="mx-1">/</span>
          <span>{String(total).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  );
};
