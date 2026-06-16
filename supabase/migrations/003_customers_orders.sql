-- ============================================================
-- 客户 / 预约 / 订单 / 收款模块
-- 在 Supabase SQL Editor 中执行（需先执行 001、002）
-- ============================================================

-- 客户表
CREATE TABLE IF NOT EXISTS public.customers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name     TEXT NOT NULL,
  phone         TEXT,
  whatsapp      TEXT,
  viber         TEXT,
  facebook      TEXT,
  address       TEXT,
  gender        TEXT CHECK (gender IN ('male', 'female', 'other')),
  birthday      DATE,
  source        TEXT,
  intent_level  TEXT CHECK (intent_level IN ('high', 'medium', 'low')),
  notes         TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_by    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 客户跟进记录
CREATE TABLE IF NOT EXISTS public.customer_follow_ups (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id   UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  content       TEXT NOT NULL,
  follow_up_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 预约（用于今日预约统计）
CREATE TABLE IF NOT EXISTS public.appointments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  scheduled_date  DATE NOT NULL,
  scheduled_time  TIME,
  status          TEXT NOT NULL DEFAULT 'scheduled'
                    CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled')),
  notes           TEXT,
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 订单表
CREATE TABLE IF NOT EXISTS public.orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number      TEXT NOT NULL UNIQUE,
  customer_id       UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  package_name      TEXT NOT NULL,
  total_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
  order_status      TEXT NOT NULL DEFAULT 'booked'
                      CHECK (order_status IN (
                        'booked', 'confirmed', 'shooting', 'shot',
                        'selecting', 'editing', 'ready', 'delivered', 'cancelled'
                      )),
  shoot_date        DATE,
  photographer_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  makeup_artist_id  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  editor_id         UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dress_info        TEXT,
  notes             TEXT,
  created_by        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 收款记录（用于今日/本月收入统计）
CREATE TABLE IF NOT EXISTS public.order_payments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount        NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT,
  notes         TEXT,
  created_by    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 新增 customers.delete 权限
INSERT INTO public.permissions (code, name, module) VALUES
  ('customers.delete', '删除/禁用客户', 'customers')
ON CONFLICT (code) DO NOTHING;

-- 给 boss、manager、sales 分配 customers.delete
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code IN ('boss', 'manager', 'sales')
  AND p.code = 'customers.delete'
ON CONFLICT DO NOTHING;

-- 订单编号生成
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT AS $$
DECLARE
  today TEXT := to_char(now(), 'YYYYMMDD');
  seq INT;
BEGIN
  SELECT COUNT(*) + 1 INTO seq
  FROM public.orders
  WHERE order_number LIKE 'ORD-' || today || '-%';
  RETURN 'ORD-' || today || '-' || lpad(seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- 创建订单时自动生成编号
CREATE OR REPLACE FUNCTION public.set_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := public.generate_order_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_set_number ON public.orders;
CREATE TRIGGER orders_set_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_order_number();

-- 收款后同步已付金额
CREATE OR REPLACE FUNCTION public.sync_order_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.orders
  SET paid_amount = (
    SELECT COALESCE(SUM(amount), 0)
    FROM public.order_payments
    WHERE order_id = COALESCE(NEW.order_id, OLD.order_id)
  ),
  updated_at = now()
  WHERE id = COALESCE(NEW.order_id, OLD.order_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payments_sync_paid ON public.order_payments;
CREATE TRIGGER payments_sync_paid
  AFTER INSERT OR UPDATE OR DELETE ON public.order_payments
  FOR EACH ROW EXECUTE FUNCTION public.sync_order_paid_amount();

-- updated_at 触发器
DROP TRIGGER IF EXISTS customers_updated_at ON public.customers;
CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS appointments_updated_at ON public.appointments;
CREATE TRIGGER appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS orders_updated_at ON public.orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;

-- customers
CREATE POLICY "customers_read" ON public.customers
  FOR SELECT TO authenticated
  USING ('customers.view' = ANY(public.get_my_permissions()));

CREATE POLICY "customers_insert" ON public.customers
  FOR INSERT TO authenticated
  WITH CHECK ('customers.create' = ANY(public.get_my_permissions()));

CREATE POLICY "customers_update" ON public.customers
  FOR UPDATE TO authenticated
  USING ('customers.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('customers.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "customers_delete" ON public.customers
  FOR DELETE TO authenticated
  USING ('customers.delete' = ANY(public.get_my_permissions()));

-- customer_follow_ups
CREATE POLICY "follow_ups_read" ON public.customer_follow_ups
  FOR SELECT TO authenticated
  USING ('customers.view' = ANY(public.get_my_permissions()));

CREATE POLICY "follow_ups_insert" ON public.customer_follow_ups
  FOR INSERT TO authenticated
  WITH CHECK ('customers.edit' = ANY(public.get_my_permissions()));

-- appointments
CREATE POLICY "appointments_read" ON public.appointments
  FOR SELECT TO authenticated
  USING ('appointments.view' = ANY(public.get_my_permissions())
      OR 'orders.view' = ANY(public.get_my_permissions())
      OR 'dashboard.view' = ANY(public.get_my_permissions()));

CREATE POLICY "appointments_insert" ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK ('appointments.create' = ANY(public.get_my_permissions()));

CREATE POLICY "appointments_update" ON public.appointments
  FOR UPDATE TO authenticated
  USING ('appointments.edit' = ANY(public.get_my_permissions()));

-- orders
CREATE POLICY "orders_read" ON public.orders
  FOR SELECT TO authenticated
  USING ('orders.view' = ANY(public.get_my_permissions()));

CREATE POLICY "orders_insert" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK ('orders.create' = ANY(public.get_my_permissions()));

CREATE POLICY "orders_update" ON public.orders
  FOR UPDATE TO authenticated
  USING ('orders.edit' = ANY(public.get_my_permissions()));

-- order_payments
CREATE POLICY "payments_read" ON public.order_payments
  FOR SELECT TO authenticated
  USING ('orders.view' = ANY(public.get_my_permissions())
      OR 'finance.view' = ANY(public.get_my_permissions()));

CREATE POLICY "payments_insert" ON public.order_payments
  FOR INSERT TO authenticated
  WITH CHECK ('orders.edit' = ANY(public.get_my_permissions())
      OR 'finance.edit' = ANY(public.get_my_permissions()));

-- 仪表盘统计函数
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'today_appointments', (
      SELECT COUNT(*) FROM public.appointments
      WHERE scheduled_date = CURRENT_DATE
        AND status NOT IN ('cancelled', 'completed')
    ),
    'today_shoots', (
      SELECT COUNT(*) FROM public.orders
      WHERE shoot_date = CURRENT_DATE
        AND order_status NOT IN ('cancelled', 'delivered')
    ),
    'today_revenue', (
      SELECT COALESCE(SUM(amount), 0) FROM public.order_payments
      WHERE payment_date = CURRENT_DATE
    ),
    'month_revenue', (
      SELECT COALESCE(SUM(amount), 0) FROM public.order_payments
      WHERE payment_date >= date_trunc('month', CURRENT_DATE)::DATE
    ),
    'pending_editing', (
      SELECT COUNT(*) FROM public.orders WHERE order_status = 'editing'
    ),
    'pending_delivery', (
      SELECT COUNT(*) FROM public.orders WHERE order_status = 'ready'
    ),
    'unpaid_balance', (
      SELECT COUNT(*) FROM public.orders
      WHERE total_amount > paid_amount AND order_status != 'cancelled'
    )
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;
