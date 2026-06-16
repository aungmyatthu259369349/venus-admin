-- ============================================================
-- 成品交付 + 财务 + 员工字段 + 营销 + 系统设置
-- 需先执行 001-005
-- ============================================================

-- 员工档案扩展
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS job_title TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hire_date DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS staff_notes TEXT;

-- 收款记录扩展（订金/尾款）
ALTER TABLE public.order_payments ADD COLUMN IF NOT EXISTS payment_type TEXT NOT NULL DEFAULT 'balance'
  CHECK (payment_type IN ('deposit', 'balance'));

-- 成品交付
CREATE TABLE IF NOT EXISTS public.delivery_tasks (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id              UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  includes_retouched    BOOLEAN NOT NULL DEFAULT true,
  includes_album        BOOLEAN NOT NULL DEFAULT false,
  includes_frame        BOOLEAN NOT NULL DEFAULT false,
  includes_usb          BOOLEAN NOT NULL DEFAULT false,
  cloud_link            TEXT,
  status                TEXT NOT NULL DEFAULT 'pending_production'
                          CHECK (status IN (
                            'pending_production', 'in_production', 'completed',
                            'client_notified', 'picked_up', 'shipped'
                          )),
  tracking_no           TEXT,
  notified_at           TIMESTAMPTZ,
  shipped_at            TIMESTAMPTZ,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 财务流水（退款/押金/赔偿/提成等）
CREATE TABLE IF NOT EXISTS public.finance_transactions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_type      TEXT NOT NULL
                          CHECK (transaction_type IN (
                            'refund', 'dress_deposit', 'dress_damage', 'commission', 'other'
                          )),
  amount                NUMERIC(12,2) NOT NULL,
  payment_method        TEXT NOT NULL DEFAULT 'cash'
                          CHECK (payment_method IN ('cash', 'kbzpay', 'wavepay', 'bank_transfer', 'other')),
  transaction_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  order_id              UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  customer_id           UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  staff_id              UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dress_reservation_id  UUID REFERENCES public.dress_reservations(id) ON DELETE SET NULL,
  notes                 TEXT,
  created_by            UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 优惠活动
CREATE TABLE IF NOT EXISTS public.promotions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  description     TEXT,
  discount_type   TEXT NOT NULL DEFAULT 'fixed'
                    CHECK (discount_type IN ('percent', 'fixed')),
  discount_value  NUMERIC(12,2) NOT NULL DEFAULT 0,
  start_date      DATE,
  end_date        DATE,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 优惠券
CREATE TABLE IF NOT EXISTS public.coupons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE,
  promotion_id    UUID REFERENCES public.promotions(id) ON DELETE SET NULL,
  max_uses        INTEGER NOT NULL DEFAULT 1,
  used_count      INTEGER NOT NULL DEFAULT 0,
  expires_at      DATE,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 客户提醒（回访/生日/纪念日）
CREATE TABLE IF NOT EXISTS public.customer_reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  reminder_type   TEXT NOT NULL
                    CHECK (reminder_type IN ('follow_up', 'birthday', 'anniversary')),
  reminder_date   DATE NOT NULL,
  notes           TEXT,
  is_done         BOOLEAN NOT NULL DEFAULT false,
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 店铺设置（单行）
CREATE TABLE IF NOT EXISTS public.shop_settings (
  id                      BOOLEAN PRIMARY KEY DEFAULT true CHECK (id = true),
  shop_name               TEXT,
  logo_url                TEXT,
  phone                   TEXT,
  email                   TEXT,
  address                 TEXT,
  business_hours          TEXT,
  order_number_prefix     TEXT DEFAULT 'ORD',
  order_number_format     TEXT DEFAULT 'ORD-{date}-{seq}',
  tax_rate                NUMERIC(5,2) DEFAULT 0,
  enabled_payment_methods TEXT[] DEFAULT ARRAY['cash','kbzpay','wavepay','bank_transfer','other'],
  notification_templates  JSONB DEFAULT '{}',
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.shop_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

-- updated_at 触发器
DROP TRIGGER IF EXISTS delivery_tasks_updated_at ON public.delivery_tasks;
CREATE TRIGGER delivery_tasks_updated_at BEFORE UPDATE ON public.delivery_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS promotions_updated_at ON public.promotions;
CREATE TRIGGER promotions_updated_at BEFORE UPDATE ON public.promotions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS shop_settings_updated_at ON public.shop_settings;
CREATE TRIGGER shop_settings_updated_at BEFORE UPDATE ON public.shop_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 财务报表 RPC
CREATE OR REPLACE FUNCTION public.get_finance_daily_report(p_date DATE DEFAULT CURRENT_DATE)
RETURNS JSON AS $$
DECLARE
  payments_total NUMERIC;
  transactions_in NUMERIC;
  transactions_out NUMERIC;
BEGIN
  SELECT COALESCE(SUM(amount), 0) INTO payments_total
  FROM public.order_payments WHERE payment_date = p_date;

  SELECT COALESCE(SUM(amount), 0) INTO transactions_in
  FROM public.finance_transactions
  WHERE transaction_date = p_date AND amount > 0;

  SELECT COALESCE(SUM(ABS(amount)), 0) INTO transactions_out
  FROM public.finance_transactions
  WHERE transaction_date = p_date AND amount < 0;

  RETURN json_build_object(
    'date', p_date,
    'order_payments', payments_total,
    'other_income', transactions_in,
    'refunds_expenses', transactions_out,
    'net_total', payments_total + transactions_in - transactions_out
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_finance_monthly_report(p_year INT, p_month INT)
RETURNS JSON AS $$
DECLARE
  start_date DATE := make_date(p_year, p_month, 1);
  end_date DATE := (start_date + INTERVAL '1 month' - INTERVAL '1 day')::DATE;
  payments_total NUMERIC;
  transactions_in NUMERIC;
  transactions_out NUMERIC;
BEGIN
  SELECT COALESCE(SUM(amount), 0) INTO payments_total
  FROM public.order_payments
  WHERE payment_date BETWEEN start_date AND end_date;

  SELECT COALESCE(SUM(amount), 0) INTO transactions_in
  FROM public.finance_transactions
  WHERE transaction_date BETWEEN start_date AND end_date AND amount > 0;

  SELECT COALESCE(SUM(ABS(amount)), 0) INTO transactions_out
  FROM public.finance_transactions
  WHERE transaction_date BETWEEN start_date AND end_date AND amount < 0;

  RETURN json_build_object(
    'year', p_year,
    'month', p_month,
    'order_payments', payments_total,
    'other_income', transactions_in,
    'refunds_expenses', transactions_out,
    'net_total', payments_total + transactions_in - transactions_out
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 客户来源统计
CREATE OR REPLACE FUNCTION public.get_customer_source_stats()
RETURNS TABLE(source TEXT, customer_count BIGINT) AS $$
  SELECT COALESCE(NULLIF(TRIM(c.source), ''), 'unknown') AS source, COUNT(*)::BIGINT
  FROM public.customers c
  WHERE c.is_active = true
  GROUP BY 1
  ORDER BY 2 DESC;
$$ LANGUAGE sql SECURITY DEFINER;

-- 新权限
INSERT INTO public.permissions (code, name, module) VALUES
  ('delivery.view',       '查看成品交付', 'delivery'),
  ('delivery.edit',       '编辑成品交付', 'delivery'),
  ('marketing.view',      '查看营销',     'marketing'),
  ('marketing.edit',      '编辑营销',     'marketing'),
  ('settings.shop',       '店铺设置',     'settings'),
  ('settings.shop.edit',  '编辑店铺设置', 'settings')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code IN ('boss', 'manager', 'sales', 'editor')
  AND p.code IN ('delivery.view','delivery.edit')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code IN ('boss', 'manager', 'sales')
  AND p.code IN ('marketing.view','marketing.edit')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code = 'boss'
  AND p.code IN ('settings.shop','settings.shop.edit')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code = 'manager'
  AND p.code = 'settings.shop'
ON CONFLICT DO NOTHING;

-- RLS
ALTER TABLE public.delivery_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "delivery_read" ON public.delivery_tasks FOR SELECT TO authenticated
  USING ('delivery.view' = ANY(public.get_my_permissions()));
CREATE POLICY "delivery_write" ON public.delivery_tasks FOR ALL TO authenticated
  USING ('delivery.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('delivery.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "finance_tx_read" ON public.finance_transactions FOR SELECT TO authenticated
  USING ('finance.view' = ANY(public.get_my_permissions()));
CREATE POLICY "finance_tx_write" ON public.finance_transactions FOR ALL TO authenticated
  USING ('finance.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('finance.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "promotions_read" ON public.promotions FOR SELECT TO authenticated
  USING ('marketing.view' = ANY(public.get_my_permissions()));
CREATE POLICY "promotions_write" ON public.promotions FOR ALL TO authenticated
  USING ('marketing.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('marketing.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "coupons_read" ON public.coupons FOR SELECT TO authenticated
  USING ('marketing.view' = ANY(public.get_my_permissions()));
CREATE POLICY "coupons_write" ON public.coupons FOR ALL TO authenticated
  USING ('marketing.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('marketing.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "reminders_read" ON public.customer_reminders FOR SELECT TO authenticated
  USING ('marketing.view' = ANY(public.get_my_permissions()));
CREATE POLICY "reminders_write" ON public.customer_reminders FOR ALL TO authenticated
  USING ('marketing.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('marketing.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "shop_settings_read" ON public.shop_settings FOR SELECT TO authenticated
  USING ('settings.shop' = ANY(public.get_my_permissions()) OR 'settings.shop.edit' = ANY(public.get_my_permissions()));
CREATE POLICY "shop_settings_write" ON public.shop_settings FOR UPDATE TO authenticated
  USING ('settings.shop.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('settings.shop.edit' = ANY(public.get_my_permissions()));
