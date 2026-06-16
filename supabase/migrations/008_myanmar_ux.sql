-- 缅甸本地化 UX 字段
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS wechat TEXT;

ALTER TABLE public.customer_follow_ups ADD COLUMN IF NOT EXISTS contact_channel TEXT
  CHECK (contact_channel IS NULL OR contact_channel IN ('facebook', 'viber', 'in_store', 'phone', 'wechat'));

ALTER TABLE public.order_payments ADD COLUMN IF NOT EXISTS payment_reference TEXT;
