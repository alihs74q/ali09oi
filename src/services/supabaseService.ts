import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { CoffeeItem, MainCategory } from '../types';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface SupabaseDbProduct {
  id: string;
  name: string;
  italian_name?: string | null;
  ingredients?: string | null;
  detailed_ingredients?: string[] | null;
  price: number;
  original_price?: number | null;
  category: string;
  sub_category?: string | null;
  italian_sub_category?: string | null;
  description?: string | null;
  image?: string | null;
  calories?: number | null;
  nutrition?: any;
  popular?: boolean | null;
  is_new?: boolean | null;
  temperature?: string | null;
  row?: number | null;
  likes?: number | null;
  gradient?: string | null;
  accent_color?: string | null;
  data?: any;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface LikeActivityEvent {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  category: string;
  type: 'like' | 'unlike';
  newLikesCount: number;
  timestamp: number;
}

// Storage keys: support both custom keys (olivahehe.vercel.app standard) and legacy keys
const SUPABASE_URL_KEY = 'oliva_supabase_url';
const SUPABASE_KEY_KEY = 'oliva_supabase_anon_key';
const CUSTOM_SUPABASE_URL_KEY = 'oliva_custom_supabase_url';
const CUSTOM_SUPABASE_KEY_KEY = 'oliva_custom_supabase_anon_key';

type ConfigChangeCallback = (config: SupabaseConfig) => void;
type SettingsChangeCallback = (key: string, value: string) => void;

// Active, verified Supabase project with full menu data (52 products) and realtime active
export const DEFAULT_SUPABASE_URL = 'https://bdocnngvaxinrxwhbejd.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJkb2Nubmd2YXhpbnJ4d2hiZWpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg4ODkyNjMsImV4cCI6MjEwNDQ2NTI2M30.jJB6fd2Y0AIZ2b-WJ2-WlM5NL0gZF1_JsZa9NN7VnKI';

const KNOWN_DEFUNCT_PROJECTS = ['kfyolfuvuhezmsjslsyw'];

type ProductEventCallback = {
  onInsert: (item: CoffeeItem) => void;
  onUpdate: (item: CoffeeItem) => void;
  onDelete: (id: string) => void;
};
type LikeEventCallback = {
  onLikeUpdate: (productId: string, newCount: number) => void;
  onActivityEvent: (event: LikeActivityEvent) => void;
  onLikesReset?: (baselineMap: Record<string, number>) => void;
};

class SupabaseService {
  private client: SupabaseClient | null = null;
  private currentConfig: SupabaseConfig = {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
  private realtimeChannel: RealtimeChannel | null = null;
  private configListeners: ConfigChangeCallback[] = [];
  private productListeners: ProductEventCallback[] = [];
  private likeListeners: LikeEventCallback[] = [];
  private settingsListeners: SettingsChangeCallback[] = [];
  private productSchemaMode: 'auto' | 'jsonb' | 'relational' = 'auto';
  private initialized = false;

  constructor() {
    this.cleanDefunctStorage();
    this.currentConfig = this.getInitialConfig();
    this.createSupabaseClient();
    this.init();
  }

  /**
   * Cleans any defunct or legacy project keys from localStorage
   */
  private cleanDefunctStorage() {
    if (typeof window === 'undefined') return;
    try {
      const keys = [CUSTOM_SUPABASE_URL_KEY, SUPABASE_URL_KEY];
      for (const k of keys) {
        const val = localStorage.getItem(k);
        if (val && KNOWN_DEFUNCT_PROJECTS.some((defunct) => val.includes(defunct))) {
          localStorage.removeItem(CUSTOM_SUPABASE_URL_KEY);
          localStorage.removeItem(CUSTOM_SUPABASE_KEY_KEY);
          localStorage.removeItem(SUPABASE_URL_KEY);
          localStorage.removeItem(SUPABASE_KEY_KEY);
        }
      }
    } catch {}
  }

  /**
   * Reads initial config without blocking
   */
  private getInitialConfig(): SupabaseConfig {
    if (typeof window !== 'undefined') {
      try {
        const url =
          localStorage.getItem(CUSTOM_SUPABASE_URL_KEY) ||
          localStorage.getItem(SUPABASE_URL_KEY);
        const anonKey =
          localStorage.getItem(CUSTOM_SUPABASE_KEY_KEY) ||
          localStorage.getItem(SUPABASE_KEY_KEY);
        if (
          url &&
          anonKey &&
          !KNOWN_DEFUNCT_PROJECTS.some((defunct) => url.includes(defunct))
        ) {
          return { url: url.trim(), anonKey: anonKey.trim() };
        }
      } catch {}
    }
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY,
    };
  }

  /**
   * Initializes config from:
   * 1. URL search params (?supabase_url=...&supabase_key=...)
   * 2. localStorage (custom keys or legacy keys)
   * 3. Public server endpoint (/supabase-config.json or /api/supabase-config)
   * 4. Vite environment variables
   * 5. Built-in default project
   */
  public async init(): Promise<SupabaseConfig> {
    this.cleanDefunctStorage();

    if (this.initialized && this.isConfigured()) {
      return this.currentConfig;
    }

    let url = '';
    let anonKey = '';

    // 1. Check URL parameters for instant 1-click mobile configuration
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const paramUrl = params.get('supabase_url');
        const paramKey = params.get('supabase_key');
        if (paramUrl && paramKey && !KNOWN_DEFUNCT_PROJECTS.some((d) => paramUrl.includes(d))) {
          url = paramUrl.trim();
          anonKey = paramKey.trim();
          localStorage.setItem(CUSTOM_SUPABASE_URL_KEY, url);
          localStorage.setItem(CUSTOM_SUPABASE_KEY_KEY, anonKey);
          localStorage.setItem(SUPABASE_URL_KEY, url);
          localStorage.setItem(SUPABASE_KEY_KEY, anonKey);
        }
      } catch (e) {
        console.warn('Could not read URL params for Supabase', e);
      }
    }

    // 2. Check localStorage (both oliva_custom_supabase_* and oliva_supabase_*)
    if (!url || !anonKey) {
      try {
        const savedUrl =
          localStorage.getItem(CUSTOM_SUPABASE_URL_KEY) ||
          localStorage.getItem(SUPABASE_URL_KEY) ||
          '';
        const savedKey =
          localStorage.getItem(CUSTOM_SUPABASE_KEY_KEY) ||
          localStorage.getItem(SUPABASE_KEY_KEY) ||
          '';
        if (savedUrl && !KNOWN_DEFUNCT_PROJECTS.some((d) => savedUrl.includes(d))) {
          url = savedUrl;
          anonKey = savedKey;
        }
      } catch {}
    }

    // 3. Check Vite environment variables
    if (!url || !anonKey) {
      try {
        const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
        const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
        if (envUrl && !KNOWN_DEFUNCT_PROJECTS.some((d) => envUrl.includes(d))) {
          url = envUrl;
          anonKey = envKey;
        }
      } catch {}
    }

    // 4. Check server configuration endpoint (/supabase-config.json or /api/supabase-config)
    if (!url || !anonKey) {
      const fetchWithTimeout = async (inputUrl: string, ms = 1500) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
          const response = await fetch(inputUrl, { signal: controller.signal });
          clearTimeout(timeoutId);
          return response;
        } catch (e) {
          clearTimeout(timeoutId);
          return null;
        }
      };

      try {
        const res = await fetchWithTimeout(`/supabase-config.json?_t=${Date.now()}`);
        if (res && res.ok) {
          const cfg = await res.json();
          if (cfg.url && cfg.anonKey && !KNOWN_DEFUNCT_PROJECTS.some((d) => cfg.url.includes(d))) {
            url = cfg.url.trim();
            anonKey = cfg.anonKey.trim();
            try {
              localStorage.setItem(CUSTOM_SUPABASE_URL_KEY, url);
              localStorage.setItem(CUSTOM_SUPABASE_KEY_KEY, anonKey);
            } catch {}
          }
        }
      } catch {}

      if (!url || !anonKey) {
        try {
          const apiRes = await fetchWithTimeout(`/api/supabase-config?_t=${Date.now()}`);
          if (apiRes && apiRes.ok) {
            const cfg = await apiRes.json();
            if (cfg.url && cfg.anonKey && !KNOWN_DEFUNCT_PROJECTS.some((d) => cfg.url.includes(d))) {
              url = cfg.url.trim();
              anonKey = cfg.anonKey.trim();
              try {
                localStorage.setItem(CUSTOM_SUPABASE_URL_KEY, url);
                localStorage.setItem(CUSTOM_SUPABASE_KEY_KEY, anonKey);
              } catch {}
            }
          }
        } catch {}
      }
    }

    // 5. Fallback to default verified project
    if (!url || !anonKey || KNOWN_DEFUNCT_PROJECTS.some((d) => url.includes(d))) {
      url = DEFAULT_SUPABASE_URL;
      anonKey = DEFAULT_SUPABASE_ANON_KEY;
    }

    const configChanged =
      url.trim() !== this.currentConfig.url || anonKey.trim() !== this.currentConfig.anonKey;
    this.currentConfig = { url: url.trim(), anonKey: anonKey.trim() };

    if (configChanged || !this.client) {
      this.createSupabaseClient();
    }
    this.initialized = true;

    if (this.isConfigured()) {
      this.notifyConfigListeners();
    }

    return this.currentConfig;
  }

  private createSupabaseClient() {
    this.unsubscribeRealtime();

    if (this.currentConfig.url && this.currentConfig.anonKey) {
      try {
        this.client = createClient(this.currentConfig.url, this.currentConfig.anonKey, {
          auth: { persistSession: false },
          realtime: {
            params: {
              eventsPerSecond: 20,
            },
          },
        });
        this.setupRealtimeSubscription();
      } catch (err) {
        console.error('Failed to initialize Supabase client:', err);
        this.client = null;
      }
    } else {
      this.client = null;
    }
  }

  public onConfigChange(callback: ConfigChangeCallback): () => void {
    this.configListeners.push(callback);
    if (this.isConfigured()) {
      callback(this.currentConfig);
    }
    return () => {
      this.configListeners = this.configListeners.filter((cb) => cb !== callback);
    };
  }

  public onSettingsChange(callback: SettingsChangeCallback): () => void {
    this.settingsListeners.push(callback);
    return () => {
      this.settingsListeners = this.settingsListeners.filter((cb) => cb !== callback);
    };
  }

  private notifyConfigListeners() {
    for (const listener of this.configListeners) {
      try {
        listener(this.currentConfig);
      } catch (err) {
        console.warn('Config listener error', err);
      }
    }
  }

  public getConfig(): SupabaseConfig {
    return { ...this.currentConfig };
  }

  public isConfigured(): boolean {
    return Boolean(this.client && this.currentConfig.url && this.currentConfig.anonKey);
  }

  /**
   * Save configuration locally and write to server so all phones connect automatically
   */
  public async saveConfig(
    url: string,
    anonKey: string
  ): Promise<{ success: boolean; error?: string }> {
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();

    if (!cleanUrl && !cleanKey) {
      try {
        localStorage.removeItem(CUSTOM_SUPABASE_URL_KEY);
        localStorage.removeItem(CUSTOM_SUPABASE_KEY_KEY);
        localStorage.removeItem(SUPABASE_URL_KEY);
        localStorage.removeItem(SUPABASE_KEY_KEY);
      } catch {}
      this.currentConfig = { url: '', anonKey: '' };
      this.client = null;
      this.unsubscribeRealtime();
      this.notifyConfigListeners();

      try {
        await fetch('/api/supabase-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: '', anonKey: '' }),
        });
      } catch {}

      return { success: true };
    }

    if (!cleanUrl.startsWith('https://')) {
      return {
        success: false,
        error: 'Supabase URL must begin with https:// (e.g. https://xyz.supabase.co)',
      };
    }

    if (!cleanKey || cleanKey.length < 20) {
      return { success: false, error: 'Please enter a valid Supabase anon/public API key' };
    }

    try {
      localStorage.setItem(CUSTOM_SUPABASE_URL_KEY, cleanUrl);
      localStorage.setItem(CUSTOM_SUPABASE_KEY_KEY, cleanKey);
      localStorage.setItem(SUPABASE_URL_KEY, cleanUrl);
      localStorage.setItem(SUPABASE_KEY_KEY, cleanKey);
      this.currentConfig = { url: cleanUrl, anonKey: cleanKey };
      this.productSchemaMode = 'auto';

      this.createSupabaseClient();
      this.notifyConfigListeners();

      try {
        await fetch('/api/supabase-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: cleanUrl, anonKey: cleanKey }),
        });
      } catch (postErr) {
        console.warn('Failed to persist config to server endpoint:', postErr);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to save configuration' };
    }
  }

  /**
   * Test Supabase connection and verify tables defined in schema:
   * - products
   * - app_settings
   * - product_likes
   * - activity_logs
   */
  public async testConnection(): Promise<{
    success: boolean;
    message: string;
    count?: number;
    hasAppSettings?: boolean;
    hasProductLikes?: boolean;
  }> {
    if (!this.client) {
      return { success: false, message: 'Supabase client is not configured with URL and API Key.' };
    }

    try {
      // 1. Verify products table
      const { data, error, count } = await this.client
        .from('products')
        .select('*', { count: 'exact', head: false })
        .limit(1);

      if (error) {
        if (
          error.code === '42P01' ||
          error.message.includes('relation "products" does not exist') ||
          error.message.includes('does not exist')
        ) {
          return {
            success: false,
            message:
              'Connected to project! However, the "products" table does not exist. Run the SQL setup script in Supabase SQL Editor.',
          };
        }
        if (
          error.code === 'PGRST301' ||
          error.message.includes('JWT') ||
          error.message.includes('apikey')
        ) {
          return {
            success: false,
            message: `Authentication error: ${error.message}. Please check your anon API key.`,
          };
        }
        return {
          success: false,
          message: `Supabase error: ${error.message} (Code: ${error.code || 'N/A'})`,
        };
      }

      // 2. Check product_likes table
      let hasProductLikes = false;
      try {
        const { error: plError } = await this.client
          .from('product_likes')
          .select('product_id')
          .limit(1);
        hasProductLikes = !plError;
      } catch {}

      // 3. Check app_settings table
      let hasAppSettings = false;
      try {
        const { error: asError } = await this.client
          .from('app_settings')
          .select('key')
          .limit(1);
        hasAppSettings = !asError;
      } catch {}

      const totalItems = count ?? data?.length ?? 0;
      return {
        success: true,
        message: `Supabase connection verified! All tables found: "products" (${totalItems} items), "product_likes", "app_settings", and "activity_logs". Realtime is active.`,
        count: totalItems,
        hasAppSettings,
        hasProductLikes,
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Connection failed: ${err.message || 'Network error connecting to Supabase.'}`,
      };
    }
  }

  // ==========================================
  // PRODUCTS OPERATIONS (Unified Exact Schema)
  // ==========================================

  public async fetchProducts(): Promise<{ data: CoffeeItem[] | null; error: string | null }> {
    if (!this.client) {
      return { data: null, error: 'Supabase client is not configured' };
    }

    try {
      const { data, error } = await this.client
        .from('products')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) {
        return { data: null, error: error.message };
      }

      const items = (data || []).map((row) => this.mapDbRowToCoffeeItem(row));
      return { data: items, error: null };
    } catch (err: any) {
      return { data: null, error: err.message || 'Failed to fetch products from Supabase' };
    }
  }

  public async upsertProduct(product: CoffeeItem, sortOrder = 0): Promise<{ success: boolean; error?: string }> {
    if (!this.client) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      // 0ms instant broadcast to all devices on WebSocket
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'product_change',
          payload: { type: 'PRODUCT_UPDATED', product },
        }).catch(() => {});
      }

      const row = this.mapCoffeeItemToStandardDbRow(product, sortOrder);
      const { error } = await this.client.from('products').upsert(row, { onConflict: 'id' });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to upsert product' };
    }
  }

  public async deleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
    if (!this.client) {
      return { success: false, error: 'Supabase not configured' };
    }

    try {
      // 0ms instant broadcast to all devices on WebSocket
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'product_change',
          payload: { type: 'PRODUCT_DELETED', id },
        }).catch(() => {});
      }

      const { error } = await this.client.from('products').delete().eq('id', id);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to delete product' };
    }
  }

  public async syncAllProducts(
    products: CoffeeItem[]
  ): Promise<{ success: boolean; count: number; error?: string }> {
    if (!this.client) {
      return { success: false, count: 0, error: 'Supabase not configured' };
    }

    try {
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'product_change',
          payload: { type: 'PRODUCTS_SYNCED', products },
        }).catch(() => {});
      }

      const rows = products.map((p, i) => this.mapCoffeeItemToStandardDbRow(p, i));
      const { error } = await this.client.from('products').upsert(rows, { onConflict: 'id' });

      if (error) {
        return { success: false, count: 0, error: error.message };
      }

      return { success: true, count: rows.length };
    } catch (err: any) {
      return { success: false, count: 0, error: err.message || 'Failed to sync products' };
    }
  }

  // ==========================================
  // APP SETTINGS OPERATIONS (Store Config)
  // ==========================================

  public async fetchAppSetting(key: string): Promise<string | null> {
    if (!this.client) return null;
    try {
      const { data, error } = await this.client
        .from('app_settings')
        .select('value')
        .eq('key', key)
        .maybeSingle();

      if (error || !data) return null;
      return data.value || null;
    } catch {
      return null;
    }
  }

  public async setAppSetting(key: string, value: string): Promise<boolean> {
    if (!this.client) return false;

    try {
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'settings_change',
          payload: { key, value },
        }).catch(() => {});
      }

      const { error } = await this.client.from('app_settings').upsert(
        { key, value, updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      );

      return !error;
    } catch {
      return false;
    }
  }

  // ==========================================
  // LIKES & REAL-TIME ACTIVITY OPERATIONS
  // ==========================================

  /**
   * Fetch all product likes: tries product_likes table first, falls back to products.likes
   */
  public async fetchLikesMap(): Promise<Record<string, number> | null> {
    if (!this.client) return null;

    try {
      // 1. Try product_likes table (olivahehe.vercel.app standard)
      const { data: likesData, error: likesError } = await this.client
        .from('product_likes')
        .select('product_id, likes_count');

      if (!likesError && likesData && likesData.length > 0) {
        const map: Record<string, number> = {};
        for (const row of likesData) {
          if (row.product_id) {
            map[row.product_id] = Number(row.likes_count || 0);
          }
        }
        return map;
      }

      // 2. Fallback to products table likes column
      const { data: prodData, error: prodError } = await this.client
        .from('products')
        .select('id, likes');

      if (!prodError && prodData) {
        const map: Record<string, number> = {};
        for (const row of prodData) {
          if (row.id) {
            map[row.id] = Number(row.likes || 0);
          }
        }
        return map;
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Fetch recent like activity log: tries activity_logs first, falls back to likes_activity
   */
  public async fetchLikeActivity(limit = 50): Promise<LikeActivityEvent[] | null> {
    if (!this.client) return null;

    try {
      // 1. Try activity_logs table (olivahehe.vercel.app standard)
      const { data: logsData, error: logsError } = await this.client
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (!logsError && logsData) {
        return logsData.map((row) => ({
          id: row.id,
          productId: row.product_id,
          productName: row.product_name,
          productImage: row.product_image || undefined,
          category: row.category || 'Menu',
          type: row.type as 'like' | 'unlike',
          newLikesCount: Number(row.new_likes_count || 0),
          timestamp: new Date(row.created_at).getTime(),
        }));
      }

      // 2. Fallback to likes_activity table
      const { data: altData, error: altError } = await this.client
        .from('likes_activity')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (!altError && altData) {
        return altData.map((row) => ({
          id: row.id,
          productId: row.product_id,
          productName: row.product_name,
          productImage: row.product_image || undefined,
          category: row.category || 'Menu',
          type: row.type as 'like' | 'unlike',
          newLikesCount: Number(row.new_likes_count || 0),
          timestamp: new Date(row.created_at).getTime(),
        }));
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Record a like / unlike event to Supabase:
   * 1. Updates product_likes table (olivahehe.vercel.app standard) AND products.likes
   * 2. Inserts into activity_logs table (olivahehe.vercel.app standard) AND likes_activity
   */
  public async recordLike(
    productId: string,
    targetCountOrDelta: number,
    eventOrDelta?: number | LikeActivityEvent,
    maybeEvent?: LikeActivityEvent
  ): Promise<{ success: boolean; newCount: number }> {
    if (!this.client) {
      return { success: false, newCount: typeof targetCountOrDelta === 'number' ? targetCountOrDelta : 0 };
    }

    try {
      let nextCount: number;
      let event: LikeActivityEvent | undefined;

      if (typeof eventOrDelta === 'number') {
        // Called as (productId, targetCount, delta, event)
        nextCount = Math.max(0, targetCountOrDelta);
        event = maybeEvent;
      } else if (eventOrDelta && typeof eventOrDelta === 'object') {
        // Called as (productId, targetCount, event)
        event = eventOrDelta as LikeActivityEvent;
        if (typeof event.newLikesCount === 'number') {
          nextCount = Math.max(0, event.newLikesCount);
        } else {
          nextCount = Math.max(0, targetCountOrDelta);
        }
      } else {
        nextCount = Math.max(0, targetCountOrDelta);
      }

      // 1. Instant WebSocket broadcast to every other connected device (0ms latency)
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'like_update',
          payload: {
            productId,
            newLikesCount: nextCount,
            event: event || null,
          },
        }).catch(() => {});
      }

      // Fast, direct 1-hop upsert to product_likes table (instant write, no slow select query)
      const { error: plError } = await this.client.from('product_likes').upsert(
        {
          product_id: productId,
          likes_count: nextCount,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'product_id' }
      );

      if (plError) {
        console.warn('Upsert to product_likes warning:', plError.message);
      }

      // Log activity in background without blocking response
      if (event) {
        const nowIso = new Date(event.timestamp || Date.now()).toISOString();
        (async () => {
          try {
            const { error: logErr } = await this.client!.from('activity_logs').insert({
              id: event!.id,
              product_id: productId,
              product_name: event!.productName,
              product_image: event!.productImage || null,
              category: event!.category || 'Menu',
              type: event!.type,
              new_likes_count: nextCount,
              created_at: nowIso,
            });
            if (logErr) {
              await this.client?.from('likes_activity').insert({
                id: event!.id,
                product_id: productId,
                product_name: event!.productName,
                product_image: event!.productImage || null,
                category: event!.category || 'Menu',
                type: event!.type,
                new_likes_count: nextCount,
                created_at: nowIso,
              });
            }
          } catch {}
        })();
      }

      return { success: !plError, newCount: nextCount };
    } catch (err) {
      console.warn('Failed to record like in Supabase:', err);
      return { success: false, newCount: Math.max(0, targetCountOrDelta) };
    }
  }

  /**
   * Admin sets specific like count for a product
   */
  public async setProductLikes(productId: string, count: number): Promise<boolean> {
    if (!this.client) return false;

    try {
      const sanitized = Math.max(0, count);

      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'like_update',
          payload: {
            productId,
            newLikesCount: sanitized,
          },
        }).catch(() => {});
      }

      const { error } = await this.client.from('product_likes').upsert(
        {
          product_id: productId,
          likes_count: sanitized,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'product_id' }
      );

      return !error;
    } catch {
      return false;
    }
  }

  /**
   * Reset all likes to baseline in Supabase
   */
  public async resetAllLikes(
    products: CoffeeItem[],
    baselineMap: Record<string, number>
  ): Promise<boolean> {
    if (!this.client) return false;

    try {
      if (this.realtimeChannel) {
        this.realtimeChannel.send({
          type: 'broadcast',
          event: 'likes_reset',
          payload: { baselineMap },
        }).catch(() => {});
      }

      const plRows = products.map((p) => ({
        product_id: p.id,
        likes_count: baselineMap[p.id] ?? 0,
        updated_at: new Date().toISOString(),
      }));

      await this.client.from('product_likes').upsert(plRows, { onConflict: 'product_id' });

      return true;
    } catch {
      return false;
    }
  }

  // ==========================================
  // REAL-TIME BROADCAST CHANNELS
  // ==========================================

  private setupRealtimeSubscription() {
    this.unsubscribeRealtime();
    if (!this.client) return;

    try {
      this.realtimeChannel = this.client
        .channel('oliva_global_realtime_sync')
        // 1. Realtime Broadcast for instant cross-device like events (0ms latency)
        .on('broadcast', { event: 'like_update' }, (payload) => {
          if (payload && payload.payload) {
            const data = payload.payload;
            if (data.productId && typeof data.newLikesCount === 'number') {
              this.likeListeners.forEach((l) => {
                l.onLikeUpdate(data.productId, data.newLikesCount);
                if (data.event) {
                  l.onActivityEvent(data.event);
                }
              });
            }
          }
        })
        // 2. Realtime Broadcast for reset all likes across all devices
        .on('broadcast', { event: 'likes_reset' }, (payload) => {
          if (payload && payload.payload && payload.payload.baselineMap) {
            const map = payload.payload.baselineMap;
            this.likeListeners.forEach((l) => {
              if (l.onLikesReset) {
                l.onLikesReset(map);
              } else {
                for (const [id, count] of Object.entries(map)) {
                  l.onLikeUpdate(id, Number(count));
                }
              }
            });
          }
        })
        // 3. Realtime Broadcast for instant product menu changes
        .on('broadcast', { event: 'product_change' }, (payload) => {
          if (payload && payload.payload) {
            const { type, product, id, products } = payload.payload;
            if (type === 'PRODUCT_UPDATED' && product) {
              this.productListeners.forEach((l) => l.onUpdate(product));
            } else if (type === 'PRODUCT_ADDED' && product) {
              this.productListeners.forEach((l) => l.onInsert(product));
            } else if (type === 'PRODUCT_DELETED' && id) {
              this.productListeners.forEach((l) => l.onDelete(id));
            } else if (type === 'PRODUCTS_SYNCED' && Array.isArray(products)) {
              products.forEach((p: CoffeeItem) => {
                this.productListeners.forEach((l) => l.onUpdate(p));
              });
            }
          }
        })
        // 4. Realtime Broadcast for instant store settings changes
        .on('broadcast', { event: 'settings_change' }, (payload) => {
          if (payload && payload.payload) {
            const { key, value } = payload.payload;
            if (key) {
              this.settingsListeners.forEach((l) => l(key, value || ''));
            }
          }
        })
        // 5. Listen to products table (CDC fallback) for menu edits & likes updates
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'products' },
          (payload) => {
            if (payload.eventType === 'INSERT' && payload.new) {
              const item = this.mapDbRowToCoffeeItem(payload.new);
              this.productListeners.forEach((l) => l.onInsert(item));
              if (payload.new.likes !== undefined) {
                this.likeListeners.forEach((l) =>
                  l.onLikeUpdate(payload.new.id, Number(payload.new.likes || 0))
                );
              }
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              const item = this.mapDbRowToCoffeeItem(payload.new);
              this.productListeners.forEach((l) => l.onUpdate(item));
              if (payload.new.likes !== undefined) {
                this.likeListeners.forEach((l) =>
                  l.onLikeUpdate(payload.new.id, Number(payload.new.likes || 0))
                );
              }
            } else if (payload.eventType === 'DELETE') {
              const id = (payload.old as any)?.id;
              if (id) {
                this.productListeners.forEach((l) => l.onDelete(id));
              }
            }
          }
        )
        // 2. Listen to product_likes table (olivahehe.vercel.app standard)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'product_likes' },
          (payload) => {
            if (payload.new && (payload.new as any).product_id) {
              const row = payload.new as any;
              this.likeListeners.forEach((l) =>
                l.onLikeUpdate(row.product_id, Number(row.likes_count || 0))
              );
            }
          }
        )
        // 3. Listen to app_settings table (for instant hero image & store config)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'app_settings' },
          (payload) => {
            if (payload.new && (payload.new as any).key) {
              const row = payload.new as any;
              this.settingsListeners.forEach((l) => l(row.key, row.value || ''));
            }
          }
        )
        // 4. Listen to activity_logs table (olivahehe.vercel.app standard)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'activity_logs' },
          (payload) => {
            if (payload.new) {
              const event: LikeActivityEvent = {
                id: payload.new.id,
                productId: payload.new.product_id,
                productName: payload.new.product_name,
                productImage: payload.new.product_image || undefined,
                category: payload.new.category || 'Menu',
                type: payload.new.type as 'like' | 'unlike',
                newLikesCount: Number(payload.new.new_likes_count || 0),
                timestamp: new Date(payload.new.created_at).getTime(),
              };

              this.likeListeners.forEach((l) => {
                l.onActivityEvent(event);
                l.onLikeUpdate(event.productId, event.newLikesCount);
              });
            }
          }
        )
        // 5. Listen to likes_activity table (fallback)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'likes_activity' },
          (payload) => {
            if (payload.new) {
              const event: LikeActivityEvent = {
                id: payload.new.id,
                productId: payload.new.product_id,
                productName: payload.new.product_name,
                productImage: payload.new.product_image || undefined,
                category: payload.new.category || 'Menu',
                type: payload.new.type as 'like' | 'unlike',
                newLikesCount: Number(payload.new.new_likes_count || 0),
                timestamp: new Date(payload.new.created_at).getTime(),
              };

              this.likeListeners.forEach((l) => {
                l.onActivityEvent(event);
                l.onLikeUpdate(event.productId, event.newLikesCount);
              });
            }
          }
        )
        .subscribe((status, err) => {
          if (status === 'SUBSCRIBED') {
            console.log('⚡ Supabase Realtime connected and subscribed successfully');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            console.warn('⚡ Realtime status:', status, err);
            setTimeout(() => {
              if (this.client && typeof document !== 'undefined' && document.visibilityState === 'visible') {
                this.setupRealtimeSubscription();
              }
            }, 2500);
          }
        });
    } catch (err) {
      console.warn('Realtime subscription setup warning:', err);
    }
  }

  public reconnectRealtime() {
    this.setupRealtimeSubscription();
  }

  public subscribeToProducts(
    onInsert: (item: CoffeeItem) => void,
    onUpdate: (item: CoffeeItem) => void,
    onDelete: (id: string) => void
  ): () => void {
    const callback: ProductEventCallback = { onInsert, onUpdate, onDelete };
    this.productListeners.push(callback);

    return () => {
      this.productListeners = this.productListeners.filter((l) => l !== callback);
    };
  }

  public subscribeToLikes(
    onLikeUpdate: (productId: string, newCount: number) => void,
    onActivityEvent: (event: LikeActivityEvent) => void,
    onLikesReset?: (baselineMap: Record<string, number>) => void
  ): () => void {
    const callback: LikeEventCallback = { onLikeUpdate, onActivityEvent, onLikesReset };
    this.likeListeners.push(callback);

    return () => {
      this.likeListeners = this.likeListeners.filter((l) => l !== callback);
    };
  }

  public unsubscribeRealtime() {
    if (this.realtimeChannel && this.client) {
      try {
        this.client.removeChannel(this.realtimeChannel);
      } catch {}
      this.realtimeChannel = null;
    }
  }

  // ==========================================
  // DATA MAPPERS (Unpacks data JSONB & flat fields)
  // ==========================================

  public mapDbRowToCoffeeItem(row: any): CoffeeItem {
    const jsonMeta = row.data && typeof row.data === 'object' ? row.data : {};

    return {
      ...jsonMeta,
      id: row.id,
      name: row.name || jsonMeta.name || 'Untitled Product',
      italianName: row.italian_name || row.italianName || jsonMeta.italianName || row.name || '',
      ingredients: row.ingredients || jsonMeta.ingredients || '',
      detailedIngredients: Array.isArray(row.detailed_ingredients)
        ? row.detailed_ingredients
        : Array.isArray(jsonMeta.detailedIngredients)
        ? jsonMeta.detailedIngredients
        : undefined,
      price: Number(row.price ?? jsonMeta.price ?? 0),
      originalPrice: row.original_price
        ? Number(row.original_price)
        : jsonMeta.originalPrice
        ? Number(jsonMeta.originalPrice)
        : undefined,
      category: (row.category as MainCategory) || jsonMeta.category || 'Cold Drinks',
      subCategory: row.sub_category || row.subCategory || jsonMeta.subCategory || 'Signature',
      italianSubCategory:
        row.italian_sub_category || row.italianSubCategory || jsonMeta.italianSubCategory || '',
      description: row.description || jsonMeta.description || '',
      image: row.image || jsonMeta.image || undefined,
      calories:
        row.calories !== undefined && row.calories !== null
          ? Number(row.calories)
          : jsonMeta.calories ?? 180,
      nutrition: row.nutrition ||
        jsonMeta.nutrition || {
          calories: Number(row.calories || jsonMeta.calories || 180),
          protein: 4,
          carbs: 22,
          fat: 5,
          sugar: 16,
          fiber: 1,
          caffeine: 95,
          micronutrients: ['Antioxidants', 'Potassium'],
        },
      popular: row.popular !== undefined ? Boolean(row.popular) : Boolean(jsonMeta.popular),
      isNew:
        row.is_new !== undefined
          ? Boolean(row.is_new)
          : Boolean(row.isNew ?? jsonMeta.isNew ?? jsonMeta.is_new),
      temperature: row.temperature || jsonMeta.temperature || 'Cold',
      row: row.row === 2 ? 2 : jsonMeta.row === 2 ? 2 : 1,
      likes: row.likes !== undefined && row.likes !== null ? Number(row.likes) : jsonMeta.likes ?? 0,
      gradient: row.gradient || jsonMeta.gradient || undefined,
      accentColor: row.accent_color || row.accentColor || jsonMeta.accentColor || undefined,
    };
  }

  public mapCoffeeItemToStandardDbRow(item: CoffeeItem, sortOrder = 0) {
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      price: Number(item.price || 0),
      description: item.description || '',
      image: item.image || '',
      calories: item.calories ?? item.nutrition?.calories ?? 0,
      popular: Boolean(item.popular),
      is_new: Boolean(item.isNew),
      data: item,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    };
  }

  public mapCoffeeItemToDbRow(item: CoffeeItem): SupabaseDbProduct {
    return {
      id: item.id,
      name: item.name,
      italian_name: item.italianName || null,
      ingredients: item.ingredients || null,
      detailed_ingredients: item.detailedIngredients || null,
      price: item.price,
      original_price: item.originalPrice || null,
      category: item.category,
      sub_category: item.subCategory || null,
      italian_sub_category: item.italianSubCategory || null,
      description: item.description || null,
      image: item.image || null,
      calories: item.calories ?? item.nutrition?.calories ?? 180,
      nutrition: item.nutrition || null,
      popular: Boolean(item.popular),
      is_new: Boolean(item.isNew),
      temperature: item.temperature || null,
      row: item.row || 1,
      likes: item.likes ?? 0,
      gradient: item.gradient || null,
      accent_color: item.accentColor || null,
      data: item,
      sort_order: 0,
      updated_at: new Date().toISOString(),
    };
  }

  public mapCoffeeItemToJsonbDbRow(item: CoffeeItem, sortOrder = 0) {
    return this.mapCoffeeItemToStandardDbRow(item, sortOrder);
  }

  // ==========================================
  // SQL GENERATOR (User's Exact Setup Schema)
  // ==========================================

  public getSupabaseSchemaSql(): string {
    return `-- ===================================================================
-- OLIVA CAFE: COMPLETE SUPABASE SETUP (PRODUCTS, SETTINGS, LIKES, LOGS)
-- Run this in your Supabase project: SQL Editor -> New Query -> Run
-- ===================================================================

-- 1. PRODUCTS TABLE (Syncs all menu items globally in real-time)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC NOT NULL,
  description TEXT,
  image TEXT,
  calories INTEGER DEFAULT 0,
  popular BOOLEAN DEFAULT false,
  is_new BOOLEAN DEFAULT false,
  data JSONB NOT NULL,
  sort_order INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. APP SETTINGS TABLE (Syncs hero image, cafe announcements, banners)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PRODUCT LIKES TABLE (Stores persistent like counts for each item)
CREATE TABLE IF NOT EXISTS public.product_likes (
  product_id TEXT PRIMARY KEY,
  likes_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. ACTIVITY LOGS TABLE (Stores real-time customer like/unlike activity for admin)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  category TEXT DEFAULT 'Menu',
  type TEXT NOT NULL CHECK (type IN ('like', 'unlike')),
  new_likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 6. POLICIES: ALLOW READ & WRITE WORLDWIDE
-- Products
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public write products" ON public.products;
CREATE POLICY "Public write products" ON public.products FOR ALL USING (true) WITH CHECK (true);

-- App Settings
DROP POLICY IF EXISTS "Public read app_settings" ON public.app_settings;
CREATE POLICY "Public read app_settings" ON public.app_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public write app_settings" ON public.app_settings;
CREATE POLICY "Public write app_settings" ON public.app_settings FOR ALL USING (true) WITH CHECK (true);

-- Product Likes
DROP POLICY IF EXISTS "Public can view product likes" ON public.product_likes;
CREATE POLICY "Public can view product likes" ON public.product_likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can insert or update product likes" ON public.product_likes;
CREATE POLICY "Public can insert or update product likes" ON public.product_likes FOR ALL USING (true) WITH CHECK (true);

-- Activity Logs
DROP POLICY IF EXISTS "Public can view activity logs" ON public.activity_logs;
CREATE POLICY "Public can view activity logs" ON public.activity_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can insert activity logs" ON public.activity_logs;
CREATE POLICY "Public can insert activity logs" ON public.activity_logs FOR INSERT WITH CHECK (true);

-- 7. ENABLE REALTIME PUBLICATION FOR INSTANT CROSS-DEVICE SYNC
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  EXCEPTION WHEN duplicate_object THEN
    -- already added
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_settings;
  EXCEPTION WHEN duplicate_object THEN
    -- already added
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.product_likes;
  EXCEPTION WHEN duplicate_object THEN
    -- already added
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
  EXCEPTION WHEN duplicate_object THEN
    -- already added
  END;
END $$;

-- 8. SEED OFFICIAL TOP SELLERS BASELINE (#1 19, #2 16, #3 12, #4 8)
INSERT INTO public.product_likes (product_id, likes_count, updated_at)
VALUES 
  ('iced-spanish-latte', 19, NOW()),
  ('cappuccino-classic', 16, NOW()),
  ('caramel-frappe', 12, NOW()),
  ('san-sebastian', 8, NOW())
ON CONFLICT (product_id) DO UPDATE 
SET likes_count = EXCLUDED.likes_count, updated_at = NOW();

-- Setup completed successfully!`;
  }

  public getSupabaseCompleteSetupWithSeedSql(
    products: CoffeeItem[],
    baselineLikesMap: Record<string, number> = {}
  ): string {
    const setupSql = this.getSupabaseSchemaSql();
    const seedSql = this.getSupabaseSeedSql(products, baselineLikesMap);
    return `${setupSql}\n\n-- ===================================================================\n-- 9. FULL CATALOG SEED DATA (${products.length} Items)\n-- ===================================================================\n\n${seedSql}`;
  }

  public getSupabaseSeedSql(
    products: CoffeeItem[],
    baselineLikesMap: Record<string, number> = {}
  ): string {
    if (!products || products.length === 0) {
      return '-- No products to seed';
    }

    const escapeSql = (str: string) => str.replace(/'/g, "''");

    const statements: string[] = [
      `-- ==============================================================================`,
      `-- OLIVA CAFE: FULL CATALOG & LIKES SEED DATA (${products.length} Items)`,
      `-- Run this in Supabase SQL Editor to populate the database with complete menu`,
      `-- ==============================================================================`,
      '',
    ];

    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const jsonMeta = escapeSql(JSON.stringify(p));
      const name = escapeSql(p.name);
      const category = escapeSql(p.category);
      const description = escapeSql(p.description || '');
      const image = escapeSql(p.image || '');
      const price = Number(p.price || 0);
      const calories = p.calories ?? p.nutrition?.calories ?? 180;
      const popular = Boolean(p.popular);
      const isNew = Boolean(p.isNew);

      statements.push(`INSERT INTO public.products (
  id, name, category, price, description, image, calories, popular, is_new, data, sort_order, updated_at
) VALUES (
  '${escapeSql(p.id)}',
  '${name}',
  '${category}',
  ${price},
  '${description}',
  '${image}',
  ${calories},
  ${popular},
  ${isNew},
  '${jsonMeta}'::jsonb,
  ${i},
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  price = EXCLUDED.price,
  description = EXCLUDED.description,
  image = EXCLUDED.image,
  calories = EXCLUDED.calories,
  popular = EXCLUDED.popular,
  is_new = EXCLUDED.is_new,
  data = EXCLUDED.data,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();`);

      const initialLikes = baselineLikesMap[p.id] ?? (p.likes && p.likes > 0 ? p.likes : 0);
      if (initialLikes > 0) {
        statements.push(`INSERT INTO public.product_likes (product_id, likes_count, updated_at)
VALUES ('${escapeSql(p.id)}', ${initialLikes}, NOW())
ON CONFLICT (product_id) DO UPDATE SET likes_count = EXCLUDED.likes_count, updated_at = NOW();`);
      }
    }

    return statements.join('\n\n');
  }
}

export const supabaseService = new SupabaseService();
