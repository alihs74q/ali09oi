import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CoffeeItem } from '../types';
import { COFFEE_ITEMS } from '../data/coffeeData';
import { supabaseService, LikeActivityEvent } from '../services/supabaseService';

// Baseline distinct like counts for the top 4 products in Top Sell.
// As requested: all other products have 0 likes.
// Top 4: #1 = 19 likes, #2 = 16 likes, #3 = 12 likes, #4 = 8 likes.
export const INITIAL_LIKE_COUNTS: Record<string, number> = {
  'iced-spanish-latte': 19,
  'cappuccino-classic': 16,
  'caramel-frappe': 12,
  'san-sebastian': 8,
};

const GLOBAL_LIKES_KEY = 'oliva_global_likes_v4';
const USER_LIKED_IDS_KEY = 'oliva_wishlist_v2';
const ACTIVITY_LOG_KEY = 'oliva_like_activity_v2';
const NOTIFICATIONS_PREF_KEY = 'oliva_admin_notif_sound_v1';
const LIKES_CHANNEL_NAME = 'oliva_likes_realtime_channel_v4';
const ADMIN_PHONE_KEY = 'oliva_admin_phone_v1';

export type { LikeActivityEvent };

export interface TopProductEntry {
  item: CoffeeItem;
  likes: number;
  rank: number;
}

interface LikesContextType {
  likesMap: Record<string, number>;
  userLikedIds: string[];
  activityLog: LikeActivityEvent[];
  notificationPermission: NotificationPermission | 'unsupported';
  isSoundEnabled: boolean;
  adminPhone: string;
  setAdminPhone: (phone: string) => void;
  sendWhatsAppAlert: (message: string, overridePhone?: string) => void;
  isLiked: (id: string) => boolean;
  getLikes: (id: string) => number;
  toggleLike: (id: string, customItem?: CoffeeItem) => void;
  getTopSellProducts: (products: CoffeeItem[], maxCount?: number) => TopProductEntry[];
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendTestNotification: () => void;
  dispatchDeviceNotification: (
    title: string,
    options?: {
      body?: string;
      icon?: string;
      tag?: string;
      data?: any;
    }
  ) => Promise<boolean>;
  toggleSound: () => void;
  clearActivityLog: () => void;
  setProductLikes: (id: string, count: number) => void;
  resetToOfficialBaseline: (currentProducts?: CoffeeItem[]) => void;
  resetAllLikesToZero: (currentProducts?: CoffeeItem[]) => void;
}

const LikesContext = createContext<LikesContextType | undefined>(undefined);

// Web Audio synthesizer chime for luxury cafe notification (zero network dependency)
const playChimeSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // Bell chime: Note 1 (E5 - 659.25Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, now);
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.4);

    // Bell chime: Note 2 (G#5 - 830.61Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(830.61, now + 0.08);
    gain2.gain.setValueAtTime(0.18, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.6);
  } catch {
    // Ignore audio permission or autoplay restrictions
  }
};

/**
 * Mobile-First Device Notification & Tactile Vibration Dispatcher
 */
export const triggerDeviceNotification = async (
  title: string,
  options: {
    body?: string;
    icon?: string;
    badge?: string;
    tag?: string;
    data?: any;
    vibratePattern?: number[];
  } = {}
): Promise<boolean> => {
  // 1. Phone physical tactile vibration
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(options.vibratePattern || [200, 100, 200]);
    } catch {
      // Ignore vibration error on unsupported platforms
    }
  }

  // 2. Check if Notification API is available and granted
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }

  const notifOptions: NotificationOptions = {
    body: options.body || '',
    icon: options.icon || '/logo.png',
    badge: options.badge || '/logo.png',
    tag: options.tag || 'oliva-notice',
    data: options.data || { url: '/' },
    // @ts-ignore
    vibrate: options.vibratePattern || [200, 100, 200],
  };

  // 3. Mobile Service Worker showNotification (crucial for phones and Android Chrome)
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, notifOptions);
        return true;
      }
    } catch (swErr) {
      console.warn('Service worker showNotification fallback', swErr);
    }
  }

  // 4. Desktop window Notification fallback
  try {
    new Notification(title, notifOptions);
    return true;
  } catch (winErr) {
    console.warn('Standard window Notification fallback', winErr);
    return false;
  }
};

export const LikesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Admin configured phone number for direct WhatsApp / SMS alerts
  const [adminPhone, setAdminPhoneState] = useState<string>(() => {
    try {
      return localStorage.getItem(ADMIN_PHONE_KEY) || '';
    } catch {
      return '';
    }
  });

  const setAdminPhone = useCallback((phone: string) => {
    setAdminPhoneState(phone);
    try {
      localStorage.setItem(ADMIN_PHONE_KEY, phone);
    } catch {}
  }, []);

  const sendWhatsAppAlert = useCallback((message: string, overridePhone?: string) => {
    const target = overridePhone || adminPhone;
    const cleanPhone = target.replace(/[^0-9]/g, '');
    const encoded = encodeURIComponent(message);
    const url = cleanPhone
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`
      : `https://api.whatsapp.com/send?text=${encoded}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, [adminPhone]);

  // Global like counts across all customers
  const [likesMap, setLikesMap] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(GLOBAL_LIKES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed === 'object' && parsed !== null) {
          return { ...INITIAL_LIKE_COUNTS, ...parsed };
        }
      }
    } catch (e) {
      console.warn('Failed to parse global likes from localStorage', e);
    }
    return INITIAL_LIKE_COUNTS;
  });

  // Current customer's personal liked product IDs (their favorites on this device)
  const [userLikedIds, setUserLikedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(USER_LIKED_IDS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse user likes from localStorage', e);
    }
    return [];
  });

  // Activity log for real-time admin monitoring
  const [activityLog, setActivityLog] = useState<LikeActivityEvent[]>(() => {
    try {
      const saved = localStorage.getItem(ACTIVITY_LOG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 50);
      }
    } catch (e) {
      console.warn('Failed to parse activity log from localStorage', e);
    }
    return [];
  });

  // Browser Notification status
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  // Audio alert preference
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(NOTIFICATIONS_PREF_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Persist global likes map to localStorage
  const persistGlobalLikes = useCallback((updatedMap: Record<string, number>) => {
    try {
      localStorage.setItem(GLOBAL_LIKES_KEY, JSON.stringify(updatedMap));
    } catch (e) {
      console.warn('Failed to persist global likes', e);
    }
  }, []);

  // Persist user favorites to localStorage
  const persistUserLikes = useCallback((updatedIds: string[]) => {
    try {
      localStorage.setItem(USER_LIKED_IDS_KEY, JSON.stringify(updatedIds));
      localStorage.setItem('oliva_wishlist', JSON.stringify(updatedIds));
    } catch (e) {
      console.warn('Failed to persist user likes', e);
    }
  }, []);

  // Persist activity log to localStorage
  const persistActivityLog = useCallback((events: LikeActivityEvent[]) => {
    try {
      localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(events.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to persist activity log', e);
    }
  }, []);

  // Toggle sound setting
  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(NOTIFICATIONS_PREF_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Clear activity history
  const clearActivityLog = useCallback(() => {
    setActivityLog([]);
    try {
      localStorage.removeItem(ACTIVITY_LOG_KEY);
    } catch {}
  }, []);

  // Request browser notification permission
  const requestNotificationPermission = useCallback(async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      return perm;
    } catch (e) {
      console.warn('Failed to request notification permission', e);
      return 'denied';
    }
  }, []);

  // Send a test browser & mobile phone notification
  const sendTestNotification = useCallback(() => {
    if (isSoundEnabled) {
      playChimeSound();
    }
    triggerDeviceNotification('🔔 Oliva Live Phone & Desktop Alert', {
      body: 'Notifications active! Your phone will vibrate and chime on customer activity.',
      icon: '/logo.png',
      tag: 'oliva-test-alert',
      vibratePattern: [250, 100, 250],
    });
  }, [isSoundEnabled]);

  // Track recent self-emitted events to avoid echoing chime on the device that tapped like
  const selfEmittedEvents = useRef<Set<string>>(new Set());

  // Track recent user-initiated like changes on this device
  // This prevents in-flight background heartbeats or stale real-time echoes from rolling back the UI
  const pendingUserLikesRef = useRef<Map<string, { count: number; timestamp: number }>>(new Map());

  // =========================================================================
  // SUPABASE REAL-TIME LIKES SYNCHRONIZATION (CROSS-DEVICE: PHONE & DESKTOP)
  // =========================================================================
  useEffect(() => {
    // Helper to merge cloud likes while respecting optimistic user actions
    const applyCloudLikes = (cloudLikes: Record<string, number>) => {
      setLikesMap((prev) => {
        const now = Date.now();
        let hasChange = false;
        const merged = { ...prev };

        for (const [k, v] of Object.entries(cloudLikes)) {
          const pending = pendingUserLikesRef.current.get(k);
          if (pending) {
            if (now - pending.timestamp < 1500 && v < pending.count) {
              // Keep optimistic state during active tap
              continue;
            } else {
              pendingUserLikesRef.current.delete(k);
            }
          }

          if (merged[k] !== v) {
            merged[k] = v;
            hasChange = true;
          }
        }

        if (hasChange) {
          persistGlobalLikes(merged);
          return merged;
        }
        return prev;
      });
    };

    // 1. Initial fetch from Supabase if connected
    const syncFromSupabase = async () => {
      if (!supabaseService.isConfigured()) return;

      try {
        const [cloudLikes, cloudActivity] = await Promise.all([
          supabaseService.fetchLikesMap(),
          supabaseService.fetchLikeActivity(50),
        ]);

        if (cloudLikes && Object.keys(cloudLikes).length > 0) {
          applyCloudLikes(cloudLikes);
        }

        if (cloudActivity && cloudActivity.length > 0) {
          setActivityLog(cloudActivity);
          persistActivityLog(cloudActivity);
        }
      } catch (err) {
        console.warn('Supabase initial likes fetch warning:', err);
      }
    };

    // Run when Supabase initializes or config changes
    syncFromSupabase();
    const unsubscribeConfig = supabaseService.onConfigChange(() => {
      syncFromSupabase();
    });

    // 2. Subscribe to Supabase Realtime changes on products & likes_activity
    const unsubscribeLikes = supabaseService.subscribeToLikes(
      // On Like count update (from any device)
      (productId, newCount) => {
        const pending = pendingUserLikesRef.current.get(productId);
        if (pending) {
          if (newCount === pending.count) {
            // Server or broadcast caught up with our local like
            pendingUserLikesRef.current.delete(productId);
          } else if (Date.now() - pending.timestamp < 1500) {
            if (newCount > pending.count) {
              // Another user liked: accept higher count immediately!
              pendingUserLikesRef.current.delete(productId);
            } else {
              // Discard stale older echo so UI doesn't bounce backwards
              return;
            }
          } else {
            pendingUserLikesRef.current.delete(productId);
          }
        }

        setLikesMap((prev) => {
          if (prev[productId] === newCount) return prev;
          const next = { ...prev, [productId]: newCount };
          persistGlobalLikes(next);
          return next;
        });
      },
      // On Activity event (like / unlike from any device)
      (event) => {
        const isSelf = selfEmittedEvents.current.has(event.id);
        if (isSelf) {
          selfEmittedEvents.current.delete(event.id);
          return;
        }

        // Add to activity log
        setActivityLog((prev) => {
          if (prev.some((e) => e.id === event.id)) return prev;
          const next = [event, ...prev].slice(0, 50);
          persistActivityLog(next);
          return next;
        });

        // Trigger chime sound and mobile alert on other devices
        if (event.type === 'like') {
          if (isSoundEnabled) {
            playChimeSound();
          }
          triggerDeviceNotification(`❤️ Customer Liked ${event.productName}!`, {
            body: `Live Total: ${event.newLikesCount} likes • Synchronized from customer device`,
            icon: event.productImage || '/logo.png',
            tag: `like-${event.productId}`,
            vibratePattern: [200, 100, 200],
          });
        }
      },
      // On Likes Reset (from Admin or another device)
      (baselineMap) => {
        pendingUserLikesRef.current.clear();
        setLikesMap(baselineMap);
        persistGlobalLikes(baselineMap);
      }
    );

    // Auto re-sync likes when user switches back to app on phone or window focuses
    const handleLikesResume = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        supabaseService.reconnectRealtime();
        syncFromSupabase();
      }
    };
    document.addEventListener('visibilitychange', handleLikesResume);
    window.addEventListener('focus', handleLikesResume);

    // High-frequency active heartbeat sync (3s) to guarantee instant updates even on restricted networks or sleepers
    const likesHeartbeat = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        supabaseService.fetchLikesMap().then((cloudLikes) => {
          if (cloudLikes && Object.keys(cloudLikes).length > 0) {
            applyCloudLikes(cloudLikes);
          }
        });
      }
    }, 3000);

    return () => {
      unsubscribeConfig();
      unsubscribeLikes();
      document.removeEventListener('visibilitychange', handleLikesResume);
      window.removeEventListener('focus', handleLikesResume);
      clearInterval(likesHeartbeat);
    };
  }, [isSoundEnabled, persistGlobalLikes, persistActivityLog]);

  // Broadcast channel for local tab-to-tab sync
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel(LIKES_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event.data) {
            if (event.data.type === 'LIKES_UPDATED' && event.data.likesMap) {
              setLikesMap(event.data.likesMap);
            }
            if (event.data.type === 'NEW_ACTIVITY_EVENT' && event.data.event) {
              const incoming = event.data.event as LikeActivityEvent;
              setActivityLog((prev) => {
                if (prev.some((e) => e.id === incoming.id)) return prev;
                const next = [incoming, ...prev].slice(0, 50);
                persistActivityLog(next);
                return next;
              });

              if (isSoundEnabled && incoming.type === 'like') {
                playChimeSound();
              }
              if (incoming.type === 'like') {
                triggerDeviceNotification(`❤️ New Customer Like on ${incoming.productName}!`, {
                  body: `Total Likes: ${incoming.newLikesCount} • Customer added to favorites`,
                  icon: incoming.productImage || '/logo.png',
                  tag: `like-${incoming.productId}`,
                  vibratePattern: [200, 100, 200],
                });
              }
            }
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel not available or failed', e);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === GLOBAL_LIKES_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            setLikesMap((prev) => ({ ...prev, ...parsed }));
          }
        } catch {}
      }
      if (e.key === ACTIVITY_LOG_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setActivityLog(parsed);
          }
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [isSoundEnabled, persistActivityLog]);

  // Check if product is liked by current user on this device
  const isLiked = useCallback(
    (id: string) => userLikedIds.includes(id),
    [userLikedIds]
  );

  // Get total likes for a product (defaults to baseline for top sell, 0 for others)
  const getLikes = useCallback(
    (id: string) => {
      const val = likesMap[id];
      if (typeof val === 'number') return val;
      if (typeof INITIAL_LIKE_COUNTS[id] === 'number') return INITIAL_LIKE_COUNTS[id];
      return 0;
    },
    [likesMap]
  );

  // Toggle like by customer (with instant local feedback AND Supabase sync)
  const toggleLike = useCallback(
    (id: string, customItem?: CoffeeItem) => {
      const alreadyLiked = userLikedIds.includes(id);
      const currentLikes = getLikes(id);

      const product = customItem || COFFEE_ITEMS.find((p) => p.id === id);
      const productName = product?.name || id;
      const productImage = product?.image;
      const category = product?.category || 'Menu';

      let nextUserIds: string[];
      let nextLikesCount: number;

      if (alreadyLiked) {
        nextUserIds = userLikedIds.filter((item) => item !== id);
        nextLikesCount = Math.max(0, currentLikes - 1);
      } else {
        nextUserIds = [...userLikedIds, id];
        nextLikesCount = currentLikes + 1;
      }

      const updatedMap = {
        ...likesMap,
        [id]: nextLikesCount,
      };

      const eventId = `like-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const event: LikeActivityEvent = {
        id: eventId,
        productId: id,
        productName,
        productImage,
        category,
        type: alreadyLiked ? 'unlike' : 'like',
        newLikesCount: nextLikesCount,
        timestamp: Date.now(),
      };

      // 1. Register pending lock to protect from background heartbeats & stale realtime echoes
      pendingUserLikesRef.current.set(id, {
        count: nextLikesCount,
        timestamp: Date.now(),
      });
      selfEmittedEvents.current.add(eventId);

      // 2. Instant local optimistic update (0ms latency)
      setUserLikedIds(nextUserIds);
      setLikesMap(updatedMap);
      setActivityLog((prev) => {
        const next = [event, ...prev].slice(0, 50);
        persistActivityLog(next);
        return next;
      });

      persistUserLikes(nextUserIds);
      persistGlobalLikes(updatedMap);

      if (!alreadyLiked && isSoundEnabled) {
        playChimeSound();
      }

      if (!alreadyLiked) {
        triggerDeviceNotification(`❤️ New Like on ${productName}!`, {
          body: `Added to favorites! Live total: ${nextLikesCount} likes`,
          icon: productImage || '/logo.png',
          tag: `like-${id}`,
          vibratePattern: [200, 100, 200],
        });
      }

      // Broadcast to other tabs on same machine
      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const channel = new BroadcastChannel(LIKES_CHANNEL_NAME);
          channel.postMessage({ type: 'LIKES_UPDATED', likesMap: updatedMap });
          channel.postMessage({ type: 'NEW_ACTIVITY_EVENT', event });
          channel.close();
        }
      } catch {}

      // 3. Immediate direct write to Supabase Cloud Database + Realtime broadcast across all devices
      supabaseService.recordLike(id, nextLikesCount, event).catch((err) => {
        console.warn('Could not sync like to Supabase:', err);
      });
    },
    [userLikedIds, likesMap, getLikes, isSoundEnabled, persistUserLikes, persistGlobalLikes, persistActivityLog]
  );

  // Set likes directly (admin utility)
  const setProductLikes = useCallback(
    (id: string, count: number) => {
      const sanitized = Math.max(0, Math.floor(count));
      const updatedMap = {
        ...likesMap,
        [id]: sanitized,
      };

      pendingUserLikesRef.current.set(id, {
        count: sanitized,
        timestamp: Date.now(),
      });

      setLikesMap(updatedMap);
      persistGlobalLikes(updatedMap);

      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const channel = new BroadcastChannel(LIKES_CHANNEL_NAME);
          channel.postMessage({ type: 'LIKES_UPDATED', likesMap: updatedMap });
          channel.close();
        }
      } catch {}

      // Push to Supabase
      supabaseService.setProductLikes(id, sanitized);
    },
    [likesMap, persistGlobalLikes]
  );

  // Reset to baseline requested by user: Top Sell has 19, 16, 12, 8 and all other products have 0
  const resetToOfficialBaseline = useCallback(
    (currentProducts?: CoffeeItem[]) => {
      setLikesMap(INITIAL_LIKE_COUNTS);
      persistGlobalLikes(INITIAL_LIKE_COUNTS);

      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const channel = new BroadcastChannel(LIKES_CHANNEL_NAME);
          channel.postMessage({ type: 'LIKES_UPDATED', likesMap: INITIAL_LIKE_COUNTS });
          channel.close();
        }
      } catch {}

      const items = currentProducts || COFFEE_ITEMS;
      supabaseService.resetAllLikes(items, INITIAL_LIKE_COUNTS);
    },
    [persistGlobalLikes]
  );

  // Reset all likes across all products strictly to 0
  const resetAllLikesToZero = useCallback(
    (currentProducts?: CoffeeItem[]) => {
      const zeroMap: Record<string, number> = {};
      const items = currentProducts || COFFEE_ITEMS;
      for (const item of items) {
        zeroMap[item.id] = 0;
      }
      setLikesMap(zeroMap);
      persistGlobalLikes(zeroMap);

      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const channel = new BroadcastChannel(LIKES_CHANNEL_NAME);
          channel.postMessage({ type: 'LIKES_UPDATED', likesMap: zeroMap });
          channel.close();
        }
      } catch {}

      supabaseService.resetAllLikes(items, {});
    },
    [persistGlobalLikes]
  );

  /**
   * Calculates the Top Sell Products.
   * Excludes tied products as requested by user.
   */
  const getTopSellProducts = useCallback(
    (products: CoffeeItem[], maxCount = 4): TopProductEntry[] => {
      const eligible = products.filter((p) => p.category !== 'Shisha');

      const productLikeData = eligible.map((item) => ({
        item,
        likes: getLikes(item.id),
      }));

      const countFrequency = new Map<number, number>();
      for (const { likes } of productLikeData) {
        if (likes > 0) {
          countFrequency.set(likes, (countFrequency.get(likes) || 0) + 1);
        }
      }

      // Any tied like count must NOT be placed in the Top 4
      const nonTiedProducts = productLikeData.filter(
        ({ likes }) => likes > 0 && countFrequency.get(likes) === 1
      );

      nonTiedProducts.sort((a, b) => b.likes - a.likes);

      return nonTiedProducts.slice(0, maxCount).map((entry, idx) => ({
        item: entry.item,
        likes: entry.likes,
        rank: idx + 1,
      }));
    },
    [getLikes]
  );

  const value = useMemo(
    () => ({
      likesMap,
      userLikedIds,
      activityLog,
      notificationPermission,
      isSoundEnabled,
      adminPhone,
      setAdminPhone,
      sendWhatsAppAlert,
      isLiked,
      getLikes,
      toggleLike,
      getTopSellProducts,
      requestNotificationPermission,
      sendTestNotification,
      dispatchDeviceNotification: triggerDeviceNotification,
      toggleSound,
      clearActivityLog,
      setProductLikes,
      resetToOfficialBaseline,
      resetAllLikesToZero,
    }),
    [
      likesMap,
      userLikedIds,
      activityLog,
      notificationPermission,
      isSoundEnabled,
      adminPhone,
      setAdminPhone,
      sendWhatsAppAlert,
      isLiked,
      getLikes,
      toggleLike,
      getTopSellProducts,
      requestNotificationPermission,
      sendTestNotification,
      toggleSound,
      clearActivityLog,
      setProductLikes,
      resetToOfficialBaseline,
      resetAllLikesToZero,
    ]
  );

  return <LikesContext.Provider value={value}>{children}</LikesContext.Provider>;
};

export const useLikes = () => {
  const context = useContext(LikesContext);
  if (!context) {
    throw new Error('useLikes must be used within a LikesProvider');
  }
  return context;
};
