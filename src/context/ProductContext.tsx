import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { CoffeeItem, MainCategory } from '../types';
import { COFFEE_ITEMS as DEFAULT_COFFEE_ITEMS } from '../data/coffeeData';
import { supabaseService, SupabaseConfig } from '../services/supabaseService';

export type SupabaseSyncStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

interface ProductContextType {
  products: CoffeeItem[];
  heroBgImage: string;
  setHeroBgImage: (url: string) => void;
  addProduct: (product: Omit<CoffeeItem, 'id'> & { id?: string }) => CoffeeItem;
  updateProduct: (id: string, updatedFields: Partial<CoffeeItem>) => void;
  deleteProduct: (id: string) => void;
  duplicateProduct: (id: string) => CoffeeItem | null;
  resetToDefault: () => void;
  exportProductsJSON: () => string;
  importProductsJSON: (jsonString: string) => { success: boolean; message: string };
  getProductById: (id: string) => CoffeeItem | undefined;
  getProductsByCategory: (category: MainCategory) => CoffeeItem[];
  
  // Supabase Integration
  isSupabaseConfigured: boolean;
  supabaseStatus: SupabaseSyncStatus;
  supabaseStatusMessage: string;
  supabaseConfig: SupabaseConfig;
  saveSupabaseConfig: (url: string, anonKey: string) => Promise<{ success: boolean; error?: string }>;
  testSupabaseConnection: () => Promise<{ success: boolean; message: string; count?: number }>;
  pushAllToSupabase: () => Promise<{ success: boolean; count: number; error?: string }>;
  pullFromSupabase: () => Promise<{ success: boolean; count: number; error?: string }>;
  getSupabaseSchemaSql: () => string;
  getSupabaseSeedSql: () => string;
}

const STORAGE_KEY = 'oliva_coffee_products_v1';
const HERO_BG_KEY = 'oliva_hero_bg_image_v1';
const PRODUCTS_CHANNEL_NAME = 'oliva_products_sync_channel';
export const DEFAULT_HERO_BG_IMAGE = '/hero-image.webp';

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [heroBgImage, setHeroBgImageState] = useState<string>(() => {
    try {
      const savedBg = localStorage.getItem(HERO_BG_KEY);
      if (savedBg && savedBg !== '/Gemini_Generated_Image_cq9oancq9oancq9o (1).jpg') {
        // Automatically upgrade legacy uncompressed PNG reference to lightweight compressed WebP
        if (savedBg === '/hero-image.png') {
          localStorage.setItem(HERO_BG_KEY, DEFAULT_HERO_BG_IMAGE);
          return DEFAULT_HERO_BG_IMAGE;
        }
        return savedBg;
      }
    } catch (e) {
      console.warn('Failed to load hero background from localStorage', e);
    }
    return DEFAULT_HERO_BG_IMAGE;
  });

  const setHeroBgImage = (url: string) => {
    const finalUrl = url.trim() || DEFAULT_HERO_BG_IMAGE;
    setHeroBgImageState(finalUrl);
    try {
      if (finalUrl && finalUrl !== DEFAULT_HERO_BG_IMAGE) {
        localStorage.setItem(HERO_BG_KEY, finalUrl);
      } else {
        localStorage.removeItem(HERO_BG_KEY);
      }
    } catch (e) {
      console.warn('Failed to save hero background to localStorage', e);
    }
    if (supabaseService.isConfigured()) {
      supabaseService.setAppSetting('hero_bg_image', finalUrl).catch(console.warn);
    }
  };

  // Supabase State
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() => supabaseService.getConfig());
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseSyncStatus>(() => 
    supabaseService.isConfigured() ? 'connecting' : 'disconnected'
  );
  const [supabaseStatusMessage, setSupabaseStatusMessage] = useState<string>(() =>
    supabaseService.isConfigured() ? 'Connecting to Supabase...' : 'Not connected (Local mode)'
  );

  // Auto-listen to configuration changes & cloud app settings
  useEffect(() => {
    const unsubConfig = supabaseService.onConfigChange((cfg) => {
      setSupabaseConfig({ ...cfg });
      if (supabaseService.isConfigured()) {
        supabaseService.fetchAppSetting('hero_bg_image').then((remoteHero) => {
          if (remoteHero && remoteHero.trim()) {
            setHeroBgImageState(remoteHero.trim());
            try {
              localStorage.setItem(HERO_BG_KEY, remoteHero.trim());
            } catch {}
          }
        }).catch(() => {});
      }
    });

    const unsubSettings = supabaseService.onSettingsChange((key, value) => {
      if (key === 'hero_bg_image') {
        const target = value.trim() || DEFAULT_HERO_BG_IMAGE;
        setHeroBgImageState(target);
        try {
          if (target && target !== DEFAULT_HERO_BG_IMAGE) {
            localStorage.setItem(HERO_BG_KEY, target);
          } else {
            localStorage.removeItem(HERO_BG_KEY);
          }
        } catch {}
      }
    });

    if (supabaseService.isConfigured()) {
      supabaseService.fetchAppSetting('hero_bg_image').then((remoteHero) => {
        if (remoteHero && remoteHero.trim()) {
          setHeroBgImageState(remoteHero.trim());
          try {
            localStorage.setItem(HERO_BG_KEY, remoteHero.trim());
          } catch {}
        }
      }).catch(() => {});
    }

    return () => {
      unsubConfig();
      unsubSettings();
    };
  }, []);

  // Mobile reconnection & re-sync on device wake / tab visibility
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && supabaseService.isConfigured()) {
        supabaseService.reconnectRealtime();
        supabaseService.fetchProducts().then(({ data }) => {
          if (data && data.length > 0) {
            setProducts(data);
          }
        }).catch(() => {});
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  // Initial products state from localStorage / defaults
  const [products, setProducts] = useState<CoffeeItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure shisha items that had empty images or missing shisha items get initialized
          const updated = parsed.map((item: CoffeeItem) => {
            const defaultMatch = DEFAULT_COFFEE_ITEMS.find((d) => d.id === item.id);
            if (defaultMatch && defaultMatch.category === 'Shisha' && !item.image) {
              return { ...item, image: defaultMatch.image };
            }
            return item;
          });

          const defaultShishas = DEFAULT_COFFEE_ITEMS.filter((d) => d.category === 'Shisha');
          for (const s of defaultShishas) {
            if (!updated.some((u: CoffeeItem) => u.id === s.id)) {
              updated.push(s);
            }
          }
          return updated;
        }
      }
    } catch (e) {
      console.warn('Failed to load products from localStorage, using default catalog', e);
    }
    return DEFAULT_COFFEE_ITEMS;
  });

  // Sync products to localStorage on any modification and broadcast update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('oliva_products_updated', { detail: products }));
      }
    } catch (e) {
      console.error('Failed to save products to localStorage', e);
    }
  }, [products]);

  // Connect and initialize Supabase data & real-time subscription
  useEffect(() => {
    if (!supabaseService.isConfigured()) {
      setSupabaseStatus('disconnected');
      setSupabaseStatusMessage('Supabase not linked (using local browser database)');
      return;
    }

    let isMounted = true;
    setSupabaseStatus('connecting');
    setSupabaseStatusMessage('Connecting to Supabase Cloud...');

    // 1. Fetch initial products from Supabase
    supabaseService.fetchProducts().then(({ data, error }) => {
      if (!isMounted) return;

      if (error) {
        console.warn('Supabase fetch products warning:', error);
        setSupabaseStatus('error');
        setSupabaseStatusMessage(`Supabase error: ${error}`);
      } else if (data && data.length > 0) {
        setProducts(data);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {}
        setSupabaseStatus('connected');
        setSupabaseStatusMessage(`Connected & Synced (${data.length} live products)`);
      } else {
        // Table exists but is empty
        setSupabaseStatus('connected');
        setSupabaseStatusMessage('Connected to Supabase (Table is ready. Click "Push All" to sync local menu)');
      }
    });

    // 2. Initial fetch app settings (like hero image)
    supabaseService.fetchAppSetting('hero_bg_image').then((val) => {
      if (isMounted && val) {
        setHeroBgImageState(val);
        try {
          localStorage.setItem(HERO_BG_KEY, val);
        } catch {}
      }
    });

    // 3. Subscribe to Supabase Realtime changes for INSTANT live updates
    const unsubscribeProducts = supabaseService.subscribeToProducts(
      // On Insert
      (insertedItem) => {
        setProducts((prev) => {
          const exists = prev.some((p) => p.id === insertedItem.id);
          const next = exists
            ? prev.map((p) => (p.id === insertedItem.id ? insertedItem : p))
            : [insertedItem, ...prev];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      },
      // On Update
      (updatedItem) => {
        setProducts((prev) => {
          const exists = prev.some((p) => p.id === updatedItem.id);
          const next = exists
            ? prev.map((p) => (p.id === updatedItem.id ? updatedItem : p))
            : [updatedItem, ...prev];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      },
      // On Delete
      (deletedId) => {
        setProducts((prev) => {
          const next = prev.filter((p) => p.id !== deletedId);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    );

    // 4. Subscribe to App Settings changes (hero bg image, etc.)
    const unsubscribeSettings = supabaseService.onSettingsChange((key, value) => {
      if (key === 'hero_bg_image' && value) {
        setHeroBgImageState(value);
        try {
          localStorage.setItem(HERO_BG_KEY, value);
        } catch {}
      }
    });

    // Auto re-fetch on tab focus/visibility change (e.g. user opening phone)
    const handleSyncOnResume = () => {
      if (document.visibilityState === 'visible' && isMounted) {
        supabaseService.fetchProducts().then(({ data }) => {
          if (isMounted && data && data.length > 0) {
            setProducts(data);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            } catch {}
          }
        });
        supabaseService.reconnectRealtime();
      }
    };

    document.addEventListener('visibilitychange', handleSyncOnResume);
    window.addEventListener('focus', handleSyncOnResume);

    // Fallback heartbeat sync every 2.5s to keep mobile devices 100% updated automatically without refresh
    const heartbeatInterval = setInterval(() => {
      if (document.visibilityState === 'visible' && isMounted) {
        supabaseService.fetchProducts().then(({ data }) => {
          if (isMounted && data && data.length > 0) {
            setProducts((prev) => {
              if (prev.length !== data.length) {
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
                } catch {}
                return data;
              }
              const hasDiff = data.some((item) => {
                const cur = prev.find((p) => p.id === item.id);
                if (!cur) return true;
                return (
                  cur.price !== item.price ||
                  cur.name !== item.name ||
                  cur.image !== item.image ||
                  cur.category !== item.category ||
                  cur.subCategory !== item.subCategory ||
                  cur.popular !== item.popular ||
                  cur.isNew !== item.isNew ||
                  cur.calories !== item.calories ||
                  cur.description !== item.description
                );
              });
              if (hasDiff) {
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
                } catch {}
                return data;
              }
              return prev;
            });
          }
        });
      }
    }, 2500);

    return () => {
      isMounted = false;
      unsubscribeProducts();
      unsubscribeSettings();
      document.removeEventListener('visibilitychange', handleSyncOnResume);
      window.removeEventListener('focus', handleSyncOnResume);
      clearInterval(heartbeatInterval);
    };
  }, [supabaseConfig.url, supabaseConfig.anonKey]);

  // Listen for storage changes and BroadcastChannel from other tabs or windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
          }
        } catch (err) {
          console.warn('Failed to parse updated products from storage event', err);
        }
      } else if (e.key === HERO_BG_KEY && e.newValue) {
        setHeroBgImageState(e.newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Instant cross-tab sync via BroadcastChannel
    let broadcastChannel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        broadcastChannel = new BroadcastChannel(PRODUCTS_CHANNEL_NAME);
        broadcastChannel.onmessage = (event) => {
          if (!event.data) return;
          if (event.data.type === 'PRODUCT_UPDATED' && event.data.product) {
            const p = event.data.product as CoffeeItem;
            setProducts((prev) => prev.map((item) => (item.id === p.id ? p : item)));
          } else if (event.data.type === 'PRODUCT_ADDED' && event.data.product) {
            const p = event.data.product as CoffeeItem;
            setProducts((prev) => {
              if (prev.some((item) => item.id === p.id)) {
                return prev.map((item) => (item.id === p.id ? p : item));
              }
              return [p, ...prev];
            });
          } else if (event.data.type === 'PRODUCT_DELETED' && event.data.id) {
            setProducts((prev) => prev.filter((item) => item.id !== event.data.id));
          } else if (event.data.type === 'PRODUCTS_RESET' && event.data.products) {
            setProducts(event.data.products);
          }
        };
      }
    } catch {}

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      if (broadcastChannel) {
        try {
          broadcastChannel.close();
        } catch {}
      }
    };
  }, []);

  // Save new Supabase configuration
  const saveSupabaseConfig = async (url: string, anonKey: string): Promise<{ success: boolean; error?: string }> => {
    const res = await supabaseService.saveConfig(url, anonKey);
    if (!res.success) {
      return res;
    }

    setSupabaseConfig(supabaseService.getConfig());

    if (!url.trim() && !anonKey.trim()) {
      setSupabaseStatus('disconnected');
      setSupabaseStatusMessage('Supabase disconnected (Local storage active)');
      return { success: true };
    }

    setSupabaseStatus('connecting');
    setSupabaseStatusMessage('Testing live Supabase connection...');

    const testRes = await supabaseService.testConnection();
    if (testRes.success) {
      setSupabaseStatus('connected');
      setSupabaseStatusMessage(testRes.message);

      // Attempt to fetch latest products
      const fetchRes = await supabaseService.fetchProducts();
      if (fetchRes.data && fetchRes.data.length > 0) {
        setProducts(fetchRes.data);
      }
      return { success: true };
    } else {
      setSupabaseStatus('error');
      setSupabaseStatusMessage(testRes.message);
      return { success: false, error: testRes.message };
    }
  };

  // Test Supabase connection
  const testSupabaseConnection = async (): Promise<{ success: boolean; message: string; count?: number }> => {
    const res = await supabaseService.testConnection();
    if (res.success) {
      setSupabaseStatus('connected');
      setSupabaseStatusMessage(res.message);
    } else {
      setSupabaseStatus('error');
      setSupabaseStatusMessage(res.message);
    }
    return res;
  };

  // Push all local products to Supabase
  const pushAllToSupabase = async (): Promise<{ success: boolean; count: number; error?: string }> => {
    const res = await supabaseService.syncAllProducts(products);
    if (res.success) {
      setSupabaseStatus('connected');
      setSupabaseStatusMessage(`Successfully synced ${res.count} products to Supabase`);
    } else {
      setSupabaseStatus('error');
      setSupabaseStatusMessage(`Push failed: ${res.error}`);
    }
    return res;
  };

  // Pull all products from Supabase
  const pullFromSupabase = async (): Promise<{ success: boolean; count: number; error?: string }> => {
    const { data, error } = await supabaseService.fetchProducts();
    if (error || !data) {
      return { success: false, count: 0, error: error || 'No data received' };
    }

    setProducts(data);
    setSupabaseStatus('connected');
    setSupabaseStatusMessage(`Loaded ${data.length} products from Supabase`);
    return { success: true, count: data.length };
  };

  // Raw SQL helpers
  const getSupabaseSchemaSql = () => supabaseService.getSupabaseSchemaSql();
  const getSupabaseSeedSql = () => supabaseService.getSupabaseSeedSql(products);

  // Broadcast helper
  const broadcastProductChange = (type: string, payload: any) => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel(PRODUCTS_CHANNEL_NAME);
        channel.postMessage({ type, ...payload });
        channel.close();
      }
    } catch {}
  };

  // Add a new product (local + Supabase instant sync)
  const addProduct = (productData: Omit<CoffeeItem, 'id'> & { id?: string }): CoffeeItem => {
    const newId = productData.id?.trim() 
      ? productData.id.toLowerCase().replace(/\s+/g, '-') 
      : `${productData.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;
    
    const newProduct: CoffeeItem = {
      ...productData,
      id: newId,
      calories: productData.calories ?? productData.nutrition?.calories ?? 180,
      nutrition: productData.nutrition || {
        calories: productData.calories ?? 180,
        protein: 4,
        carbs: 22,
        fat: 5,
        sugar: 16,
        fiber: 1,
        caffeine: 95,
        micronutrients: ['Antioxidants', 'Potassium'],
      },
    };

    setProducts((prev) => {
      const next = [newProduct, ...prev.filter((p) => p.id !== newId)];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    broadcastProductChange('PRODUCT_ADDED', { product: newProduct });

    // If Supabase is connected, sync instantly
    if (supabaseService.isConfigured()) {
      supabaseService.upsertProduct(newProduct).catch((err) => {
        console.error('Failed to sync added product to Supabase', err);
      });
    }

    return newProduct;
  };

  // Update existing product (local + Supabase instant sync)
  const updateProduct = (id: string, updatedFields: Partial<CoffeeItem>) => {
    const currentTarget = products.find((item) => item.id === id);
    let resolvedItem: CoffeeItem | null = null;

    if (currentTarget) {
      resolvedItem = { ...currentTarget, ...updatedFields };
      if (updatedFields.calories !== undefined && resolvedItem.nutrition) {
        resolvedItem.nutrition = {
          ...resolvedItem.nutrition,
          calories: updatedFields.calories,
        };
      } else if (updatedFields.nutrition?.calories !== undefined) {
        resolvedItem.calories = updatedFields.nutrition.calories;
      }
    }

    setProducts((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;

      const updated: CoffeeItem = { ...target, ...updatedFields };
      if (updatedFields.calories !== undefined && updated.nutrition) {
        updated.nutrition = {
          ...updated.nutrition,
          calories: updatedFields.calories,
        };
      } else if (updatedFields.nutrition?.calories !== undefined) {
        updated.calories = updatedFields.nutrition.calories;
      }

      resolvedItem = updated;
      const next = prev.map((item) => (item.id === id ? updated : item));

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}

      return next;
    });

    if (resolvedItem) {
      const itemToSync = resolvedItem;
      broadcastProductChange('PRODUCT_UPDATED', { product: itemToSync });

      // If Supabase is configured, sync update instantly
      if (supabaseService.isConfigured()) {
        supabaseService.upsertProduct(itemToSync).then((res) => {
          if (!res.success) {
            console.error('Failed to sync updated product to Supabase:', res.error);
          }
        }).catch((err) => {
          console.error('Failed to sync updated product to Supabase', err);
        });
      }
    }
  };

  // Delete a product (local + Supabase instant sync)
  const deleteProduct = (id: string) => {
    setProducts((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    broadcastProductChange('PRODUCT_DELETED', { id });

    // If Supabase is configured, delete from database instantly
    if (supabaseService.isConfigured()) {
      supabaseService.deleteProduct(id).catch((err) => {
        console.error('Failed to delete product from Supabase', err);
      });
    }
  };

  // Duplicate an existing product (local + Supabase instant sync)
  const duplicateProduct = (id: string): CoffeeItem | null => {
    const existing = products.find((p) => p.id === id);
    if (!existing) return null;

    const cloned: CoffeeItem = {
      ...existing,
      id: `${existing.id}-copy-${Date.now().toString().slice(-4)}`,
      name: `${existing.name} (Copy)`,
      italianName: `${existing.italianName} (Copia)`,
      isNew: true,
    };

    setProducts((prev) => {
      const next = [cloned, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    broadcastProductChange('PRODUCT_ADDED', { product: cloned });

    if (supabaseService.isConfigured()) {
      supabaseService.upsertProduct(cloned).catch((err) => {
        console.error('Failed to sync duplicated product to Supabase', err);
      });
    }

    return cloned;
  };

  // Reset to original dataset
  const resetToDefault = () => {
    setProducts(DEFAULT_COFFEE_ITEMS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_COFFEE_ITEMS));
    } catch (e) {
      console.error('Failed to update localStorage', e);
    }

    broadcastProductChange('PRODUCTS_RESET', { products: DEFAULT_COFFEE_ITEMS });

    if (supabaseService.isConfigured()) {
      supabaseService.syncAllProducts(DEFAULT_COFFEE_ITEMS).catch((err) => {
        console.error('Failed to sync reset items to Supabase', err);
      });
    }
  };

  // Export JSON
  const exportProductsJSON = (): string => {
    return JSON.stringify(products, null, 2);
  };

  // Import JSON
  const importProductsJSON = (jsonString: string): { success: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return { success: false, message: 'Invalid format: Expected a non-empty array of products.' };
      }
      // Basic validation
      const valid = parsed.every((item) => item.id && item.name && typeof item.price === 'number');
      if (!valid) {
        return { success: false, message: 'Invalid items: All items must have an id, name, and price.' };
      }
      setProducts(parsed);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      } catch {}

      broadcastProductChange('PRODUCTS_RESET', { products: parsed });

      if (supabaseService.isConfigured()) {
        supabaseService.syncAllProducts(parsed).catch((err) => {
          console.error('Failed to sync imported products to Supabase', err);
        });
      }

      return { success: true, message: `Successfully imported ${parsed.length} products.` };
    } catch (e: any) {
      return { success: false, message: `JSON Parse error: ${e.message || 'Unknown error'}` };
    }
  };

  const getProductById = (id: string) => products.find((p) => p.id === id);

  const getProductsByCategory = (category: MainCategory) =>
    products.filter((p) => p.category === category);

  return (
    <ProductContext.Provider
      value={{
        products,
        heroBgImage,
        setHeroBgImage,
        addProduct,
        updateProduct,
        deleteProduct,
        duplicateProduct,
        resetToDefault,
        exportProductsJSON,
        importProductsJSON,
        getProductById,
        getProductsByCategory,
        isSupabaseConfigured: supabaseService.isConfigured(),
        supabaseStatus,
        supabaseStatusMessage,
        supabaseConfig,
        saveSupabaseConfig,
        testSupabaseConnection,
        pushAllToSupabase,
        pullFromSupabase,
        getSupabaseSchemaSql,
        getSupabaseSeedSql,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};
