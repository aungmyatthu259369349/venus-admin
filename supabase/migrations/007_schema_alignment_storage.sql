-- ============================================================
-- 架构对齐：标准视图名 + notifications + expenses + Storage
-- 需先执行 001-006
-- ============================================================

-- 标准命名视图（与架构文档对应，底层表保持不变）
CREATE OR REPLACE VIEW public.payments AS
  SELECT * FROM public.order_payments;

CREATE OR REPLACE VIEW public.deliveries AS
  SELECT * FROM public.delivery_tasks;

CREATE OR REPLACE VIEW public.dress_bookings AS
  SELECT * FROM public.dress_reservations;

CREATE OR REPLACE VIEW public.customer_followups AS
  SELECT * FROM public.customer_follow_ups;

CREATE OR REPLACE VIEW public.settings AS
  SELECT * FROM public.shop_settings;

-- 支出记录（独立于收款流水）
CREATE TABLE IF NOT EXISTS public.expenses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category        TEXT NOT NULL DEFAULT 'other',
  amount          NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  expense_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method  TEXT NOT NULL DEFAULT 'cash'
                    CHECK (payment_method IN ('cash', 'kbzpay', 'wavepay', 'bank_transfer', 'other')),
  description     TEXT,
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 通知记录
CREATE TABLE IF NOT EXISTS public.notifications (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_type    TEXT NOT NULL DEFAULT 'customer'
                      CHECK (recipient_type IN ('customer', 'staff')),
  customer_id       UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  staff_id          UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id          UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  title             TEXT NOT NULL,
  body              TEXT,
  channel           TEXT NOT NULL DEFAULT 'app'
                      CHECK (channel IN ('sms', 'email', 'app')),
  status            TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'sent', 'failed')),
  sent_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "expenses_read" ON public.expenses FOR SELECT TO authenticated
  USING ('finance.view' = ANY(public.get_my_permissions()));
CREATE POLICY "expenses_write" ON public.expenses FOR ALL TO authenticated
  USING ('finance.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('finance.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "notifications_read" ON public.notifications FOR SELECT TO authenticated
  USING ('marketing.view' = ANY(public.get_my_permissions()) OR 'orders.view' = ANY(public.get_my_permissions()));
CREATE POLICY "notifications_write" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK ('marketing.edit' = ANY(public.get_my_permissions()) OR 'orders.edit' = ANY(public.get_my_permissions()));

-- ============================================================
-- Supabase Storage Buckets（高清图建议存外链，Bucket 存小文件）
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('package-images',      'package-images',      true,  5242880,  ARRAY['image/jpeg','image/png','image/webp']),
  ('dress-images',        'dress-images',        true,  5242880,  ARRAY['image/jpeg','image/png','image/webp']),
  ('customer-contracts',  'customer-contracts',  false, 10485760, ARRAY['application/pdf','image/jpeg','image/png']),
  ('raw-photo-links',     'raw-photo-links',     false, 1048576,  NULL),
  ('edited-photo-links',  'edited-photo-links',  false, 1048576,  NULL),
  ('delivery-files',      'delivery-files',      false, 52428800, NULL),
  ('staff-avatars',       'staff-avatars',       true,  2097152,  ARRAY['image/jpeg','image/png','image/webp']),
  ('shop-assets',         'shop-assets',         true,  5242880,  ARRAY['image/jpeg','image/png','image/webp','image/svg+xml'])
ON CONFLICT (id) DO NOTHING;

-- Storage 策略：认证用户可读；有编辑权限者可写
CREATE POLICY "storage_public_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('package-images','dress-images','staff-avatars','shop-assets'));

CREATE POLICY "storage_authenticated_read_private" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('customer-contracts','raw-photo-links','edited-photo-links','delivery-files'));

CREATE POLICY "storage_authenticated_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN (
    'package-images','dress-images','customer-contracts',
    'raw-photo-links','edited-photo-links','delivery-files',
    'staff-avatars','shop-assets'
  ));

CREATE POLICY "storage_authenticated_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN (
    'package-images','dress-images','customer-contracts',
    'raw-photo-links','edited-photo-links','delivery-files',
    'staff-avatars','shop-assets'
  ));

CREATE POLICY "storage_authenticated_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN (
    'package-images','dress-images','customer-contracts',
    'raw-photo-links','edited-photo-links','delivery-files',
    'staff-avatars','shop-assets'
  ));

-- 公开 bucket 匿名可读（套餐图、礼服图、Logo）
CREATE POLICY "storage_anon_read_public" ON storage.objects FOR SELECT TO anon
  USING (bucket_id IN ('package-images','dress-images','staff-avatars','shop-assets'));
