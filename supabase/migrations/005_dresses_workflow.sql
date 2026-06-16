-- ============================================================
-- 礼服升级 + 拍摄任务 + 选片 + 修图
-- 需先执行 001-004
-- ============================================================

-- 礼服状态升级
ALTER TABLE public.dresses DROP CONSTRAINT IF EXISTS dresses_status_check;
ALTER TABLE public.dresses ADD CONSTRAINT dresses_status_check
  CHECK (status IN ('available', 'reserved', 'rented', 'cleaning', 'maintenance', 'retired'));

-- 礼服预约/出租记录
CREATE TABLE IF NOT EXISTS public.dress_reservations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dress_id            UUID NOT NULL REFERENCES public.dresses(id) ON DELETE RESTRICT,
  order_id            UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  customer_id         UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  reserved_from       DATE NOT NULL DEFAULT CURRENT_DATE,
  reserved_to         DATE,
  rental_fee          NUMERIC(12,2) DEFAULT 0,
  damage_compensation NUMERIC(12,2) DEFAULT 0,
  status              TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'returned', 'damaged')),
  notes               TEXT,
  returned_at         TIMESTAMPTZ,
  created_by          UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 清洗记录
CREATE TABLE IF NOT EXISTS public.dress_cleaning_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dress_id        UUID NOT NULL REFERENCES public.dresses(id) ON DELETE CASCADE,
  reservation_id  UUID REFERENCES public.dress_reservations(id) ON DELETE SET NULL,
  notes           TEXT,
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 拍摄任务
CREATE TABLE IF NOT EXISTS public.shoot_tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  task_role       TEXT NOT NULL CHECK (task_role IN ('photographer', 'makeup')),
  assignee_id     UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  shoot_date      DATE,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'in_progress', 'completed')),
  raw_photos_url  TEXT,
  notes           TEXT,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 选片管理
CREATE TABLE IF NOT EXISTS public.photo_selections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  raw_photos_url  TEXT,
  selected_count  INTEGER NOT NULL DEFAULT 0,
  extra_count     INTEGER NOT NULL DEFAULT 0,
  extra_fee       NUMERIC(12,2) NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'not_uploaded'
                    CHECK (status IN ('not_uploaded', 'pending_client', 'client_selected', 'confirmed')),
  confirmed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 修图管理
CREATE TABLE IF NOT EXISTS public.editing_tasks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  editor_id         UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  retouch_count     INTEGER NOT NULL DEFAULT 0,
  deadline          DATE,
  progress_notes    TEXT,
  client_feedback   TEXT,
  retouched_url     TEXT,
  status            TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'editing', 'pending_review', 'client_revision', 'completed')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS shoot_tasks_updated_at ON public.shoot_tasks;
CREATE TRIGGER shoot_tasks_updated_at BEFORE UPDATE ON public.shoot_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS photo_selections_updated_at ON public.photo_selections;
CREATE TRIGGER photo_selections_updated_at BEFORE UPDATE ON public.photo_selections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS editing_tasks_updated_at ON public.editing_tasks;
CREATE TRIGGER editing_tasks_updated_at BEFORE UPDATE ON public.editing_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 归还礼服时自动更新状态为清洗中
CREATE OR REPLACE FUNCTION public.on_dress_returned()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('returned', 'damaged') AND OLD.status = 'active' THEN
    NEW.returned_at := now();
    UPDATE public.dresses SET status = 'cleaning' WHERE id = NEW.dress_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS dress_returned_trigger ON public.dress_reservations;
CREATE TRIGGER dress_returned_trigger
  BEFORE UPDATE ON public.dress_reservations
  FOR EACH ROW EXECUTE FUNCTION public.on_dress_returned();

-- 新权限
INSERT INTO public.permissions (code, name, module) VALUES
  ('shoot_tasks.view',  '查看拍摄任务', 'shoot_tasks'),
  ('shoot_tasks.edit',  '编辑拍摄任务', 'shoot_tasks'),
  ('selection.view',    '查看选片',     'selection'),
  ('selection.edit',    '编辑选片',     'selection'),
  ('editing.view',      '查看修图',     'editing'),
  ('editing.edit',      '编辑修图',     'editing')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code IN ('boss', 'manager', 'sales', 'photographer', 'makeup', 'editor')
  AND p.code IN ('shoot_tasks.view','shoot_tasks.edit','selection.view','selection.edit','editing.view','editing.edit')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE r.code = 'dress_manager'
  AND p.code IN ('dresses.view','dresses.create','dresses.edit')
ON CONFLICT DO NOTHING;

-- RLS
ALTER TABLE public.dress_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dress_cleaning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shoot_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editing_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dress_reservations_all" ON public.dress_reservations FOR ALL TO authenticated
  USING ('dresses.view' = ANY(public.get_my_permissions()))
  WITH CHECK ('dresses.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "dress_cleaning_all" ON public.dress_cleaning_logs FOR ALL TO authenticated
  USING ('dresses.view' = ANY(public.get_my_permissions()))
  WITH CHECK ('dresses.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "shoot_tasks_read" ON public.shoot_tasks FOR SELECT TO authenticated
  USING ('shoot_tasks.view' = ANY(public.get_my_permissions()));
CREATE POLICY "shoot_tasks_write" ON public.shoot_tasks FOR ALL TO authenticated
  USING ('shoot_tasks.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('shoot_tasks.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "selection_read" ON public.photo_selections FOR SELECT TO authenticated
  USING ('selection.view' = ANY(public.get_my_permissions()));
CREATE POLICY "selection_write" ON public.photo_selections FOR ALL TO authenticated
  USING ('selection.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('selection.edit' = ANY(public.get_my_permissions()));

CREATE POLICY "editing_read" ON public.editing_tasks FOR SELECT TO authenticated
  USING ('editing.view' = ANY(public.get_my_permissions()));
CREATE POLICY "editing_write" ON public.editing_tasks FOR ALL TO authenticated
  USING ('editing.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('editing.edit' = ANY(public.get_my_permissions()));
