-- ===================================================================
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

-- Setup completed successfully!
