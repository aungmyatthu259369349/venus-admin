-- ============================================================
-- 订单状态升级 + 预约排期 + 套餐 + 礼服
-- 需先执行 001、002、003
-- ============================================================

-- 影棚/外景场地
CREATE TABLE IF NOT EXISTS public.studios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'studio' CHECK (location_type IN ('studio', 'outdoor')),
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.studios (name, location_type) VALUES
  ('主影棚 A', 'studio'),
  ('主影棚 B', 'studio'),
  ('外景基地', 'outdoor');

-- 套餐
CREATE TABLE IF NOT EXISTS public.packages (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL,
  price                 NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_price        NUMERIC(12,2),
  shoot_duration        INTEGER DEFAULT 120,
  outfit_count          INTEGER DEFAULT 1,
  retouch_count         INTEGER DEFAULT 0,
  raw_photo_count       INTEGER DEFAULT 0,
  album_count           INTEGER DEFAULT 0,
  frame_count           INTEGER DEFAULT 0,
  description           TEXT,
  image_url             TEXT,
  is_active             BOOLEAN NOT NULL DEFAULT true,
  is_hot                BOOLEAN NOT NULL DEFAULT false,
  sort_order            INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 礼服
CREATE TABLE IF NOT EXISTS public.dresses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dress_code    TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  dress_type    TEXT,
  color         TEXT,
  size          TEXT,
  image_url     TEXT,
  rental_price  NUMERIC(12,2) DEFAULT 0,
  deposit       NUMERIC(12,2) DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'available'
                  CHECK (status IN ('available', 'rented', 'maintenance', 'retired')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 升级 appointments → 完整排期
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS photographer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS makeup_artist_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS studio_id UUID REFERENCES public.studios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS end_time TIME,
  ADD COLUMN IF NOT EXISTS location_type TEXT DEFAULT 'studio' CHECK (location_type IN ('studio', 'outdoor'));

-- 改期记录
CREATE TABLE IF NOT EXISTS public.schedule_reschedule_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id   UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  old_date      DATE NOT NULL,
  old_start     TIME,
  old_end       TIME,
  new_date      DATE NOT NULL,
  new_start     TIME,
  new_end       TIME,
  reason        TEXT,
  created_by    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 升级订单表
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contract_url TEXT,
  ADD COLUMN IF NOT EXISTS contract_file_name TEXT,
  ADD COLUMN IF NOT EXISTS edit_progress_notes TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'pending'
    CHECK (delivery_status IN ('pending', 'in_progress', 'delivered'));

-- 迁移旧订单状态到新状态
UPDATE public.orders SET order_status = 'pending_confirm' WHERE order_status = 'booked';
UPDATE public.orders SET order_status = 'deposit_paid' WHERE order_status = 'confirmed';
UPDATE public.orders SET order_status = 'shoot_scheduled' WHERE order_status IN ('shooting', 'confirmed');
UPDATE public.orders SET order_status = 'shoot_done' WHERE order_status = 'shot';
UPDATE public.orders SET order_status = 'pending_select' WHERE order_status = 'selecting';
UPDATE public.orders SET order_status = 'pending_edit' WHERE order_status = 'editing' AND edit_progress_notes IS NULL;
UPDATE public.orders SET order_status = 'pending_delivery' WHERE order_status = 'ready';
UPDATE public.orders SET order_status = 'completed' WHERE order_status = 'delivered';

-- 替换订单状态约束
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_order_status_check
  CHECK (order_status IN (
    'pending_confirm', 'deposit_paid', 'shoot_scheduled', 'shoot_done',
    'pending_select', 'pending_edit', 'editing', 'pending_client_confirm',
    'pending_production', 'pending_delivery', 'completed', 'cancelled', 'refunded'
  ));

-- 修图进度记录
CREATE TABLE IF NOT EXISTS public.order_edit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  stage       TEXT NOT NULL,
  notes       TEXT,
  created_by  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 新权限
INSERT INTO public.permissions (code, name, module) VALUES
  ('packages.view',  '查看套餐', 'packages'),
  ('packages.create','新增套餐', 'packages'),
  ('packages.edit',  '编辑套餐', 'packages'),
  ('dresses.view',   '查看礼服', 'dresses'),
  ('dresses.create', '新增礼服', 'dresses'),
  ('dresses.edit',   '编辑礼服', 'dresses')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code IN ('boss', 'manager', 'sales')
  AND p.code IN ('packages.view','packages.create','packages.edit','dresses.view','dresses.create','dresses.edit')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code = 'dress_manager'
  AND p.code IN ('dresses.view','dresses.create','dresses.edit','orders.view')
ON CONFLICT DO NOTHING;

-- updated_at
DROP TRIGGER IF EXISTS packages_updated_at ON public.packages;
CREATE TRIGGER packages_updated_at BEFORE UPDATE ON public.packages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS dresses_updated_at ON public.dresses;
CREATE TRIGGER dresses_updated_at BEFORE UPDATE ON public.dresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 时间冲突检测函数
CREATE OR REPLACE FUNCTION public.check_schedule_conflict(
  p_date DATE, p_start TIME, p_end TIME,
  p_photographer_id UUID, p_makeup_id UUID, p_studio_id UUID,
  p_exclude_id UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.scheduled_date = p_date
      AND a.status NOT IN ('cancelled', 'completed')
      AND (p_exclude_id IS NULL OR a.id != p_exclude_id)
      AND a.scheduled_time IS NOT NULL AND p_start IS NOT NULL
      AND (a.scheduled_time, COALESCE(a.end_time, a.scheduled_time + interval '2 hours'))
          OVERLAPS (p_start, COALESCE(p_end, p_start + interval '2 hours'))
      AND (
        (p_photographer_id IS NOT NULL AND a.photographer_id = p_photographer_id) OR
        (p_makeup_id IS NOT NULL AND a.makeup_artist_id = p_makeup_id) OR
        (p_studio_id IS NOT NULL AND a.studio_id = p_studio_id)
      )
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- 更新仪表盘统计
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS JSON AS $$
BEGIN
  RETURN json_build_object(
    'today_appointments', (
      SELECT COUNT(*) FROM public.appointments
      WHERE scheduled_date = CURRENT_DATE AND status NOT IN ('cancelled', 'completed')
    ),
    'today_shoots', (
      SELECT COUNT(*) FROM public.orders
      WHERE shoot_date = CURRENT_DATE AND order_status NOT IN ('cancelled', 'refunded', 'completed')
    ),
    'today_revenue', (
      SELECT COALESCE(SUM(amount), 0) FROM public.order_payments WHERE payment_date = CURRENT_DATE
    ),
    'month_revenue', (
      SELECT COALESCE(SUM(amount), 0) FROM public.order_payments
      WHERE payment_date >= date_trunc('month', CURRENT_DATE)::DATE
    ),
    'pending_editing', (
      SELECT COUNT(*) FROM public.orders WHERE order_status IN ('pending_edit', 'editing')
    ),
    'pending_delivery', (
      SELECT COUNT(*) FROM public.orders WHERE order_status IN ('pending_delivery', 'pending_production')
    ),
    'unpaid_balance', (
      SELECT COUNT(*) FROM public.orders
      WHERE total_amount > paid_amount AND order_status NOT IN ('cancelled', 'refunded')
    )
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- RLS
ALTER TABLE public.studios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_reschedule_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_edit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "studios_read" ON public.studios FOR SELECT TO authenticated USING (true);
CREATE POLICY "packages_read" ON public.packages FOR SELECT TO authenticated
  USING ('packages.view' = ANY(public.get_my_permissions()) OR is_active = true);
CREATE POLICY "packages_write" ON public.packages FOR ALL TO authenticated
  USING ('packages.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('packages.create' = ANY(public.get_my_permissions()) OR 'packages.edit' = ANY(public.get_my_permissions()));
CREATE POLICY "dresses_read" ON public.dresses FOR SELECT TO authenticated
  USING ('dresses.view' = ANY(public.get_my_permissions()));
CREATE POLICY "dresses_write" ON public.dresses FOR ALL TO authenticated
  USING ('dresses.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('dresses.create' = ANY(public.get_my_permissions()) OR 'dresses.edit' = ANY(public.get_my_permissions()));
CREATE POLICY "reschedule_read" ON public.schedule_reschedule_logs FOR SELECT TO authenticated
  USING ('appointments.view' = ANY(public.get_my_permissions()));
CREATE POLICY "reschedule_insert" ON public.schedule_reschedule_logs FOR INSERT TO authenticated
  WITH CHECK ('appointments.edit' = ANY(public.get_my_permissions()));
CREATE POLICY "edit_logs_read" ON public.order_edit_logs FOR SELECT TO authenticated
  USING ('orders.view' = ANY(public.get_my_permissions()));
CREATE POLICY "edit_logs_insert" ON public.order_edit_logs FOR INSERT TO authenticated
  WITH CHECK ('orders.edit' = ANY(public.get_my_permissions()));

-- appointments 写权限补充
DROP POLICY IF EXISTS "appointments_delete" ON public.appointments;
CREATE POLICY "appointments_delete" ON public.appointments FOR DELETE TO authenticated
  USING ('appointments.edit' = ANY(public.get_my_permissions()));
