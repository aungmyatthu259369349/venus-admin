-- ============================================================
-- 影楼后台 · 登录 / 权限系统
-- 在 Supabase Dashboard → SQL Editor 中执行此脚本
-- ============================================================

-- 角色表
CREATE TABLE IF NOT EXISTS public.roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 权限表
CREATE TABLE IF NOT EXISTS public.permissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  module      TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 角色 ↔ 权限
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id       UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 员工档案（关联 Supabase Auth 用户）
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  phone       TEXT,
  role_id     UUID NOT NULL REFERENCES public.roles(id),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 登录日志
CREATE TABLE IF NOT EXISTS public.login_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email       TEXT NOT NULL,
  ip_address  TEXT,
  user_agent  TEXT,
  success     BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 初始角色
-- ============================================================
INSERT INTO public.roles (code, name, description) VALUES
  ('boss',           '老板',       '最高权限，可查看所有数据'),
  ('manager',        '店长',       '门店管理，员工与订单管理'),
  ('sales',          '客服/销售',  '接单、预约、客户跟进'),
  ('photographer',   '摄影师',     '查看拍摄档期与客户信息'),
  ('makeup',         '化妆师',     '查看化妆档期与客户信息'),
  ('editor',         '修图师',     '接片、修图、交付进度'),
  ('finance',        '财务',       '收款、退款、财务报表'),
  ('dress_manager',  '礼服管理员', '礼服借还、库存管理')
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- 初始权限（按模块划分，后续模块继续追加）
-- ============================================================
INSERT INTO public.permissions (code, name, module) VALUES
  -- 仪表盘
  ('dashboard.view',        '查看仪表盘',     'dashboard'),
  -- 员工管理
  ('employees.view',        '查看员工',       'employees'),
  ('employees.create',      '新增员工',       'employees'),
  ('employees.edit',        '编辑员工',       'employees'),
  ('employees.delete',      '停用员工',       'employees'),
  -- 角色权限
  ('roles.view',            '查看角色权限',   'roles'),
  ('roles.edit',            '编辑角色权限',   'roles'),
  -- 登录日志
  ('login_logs.view',       '查看登录日志',   'login_logs'),
  -- 个人设置
  ('settings.profile',      '编辑个人资料',   'settings'),
  ('settings.password',     '修改密码',       'settings'),
  -- 预留：客户模块
  ('customers.view',        '查看客户',       'customers'),
  ('customers.create',      '新增客户',       'customers'),
  ('customers.edit',        '编辑客户',       'customers'),
  -- 预留：预约模块
  ('appointments.view',     '查看预约',       'appointments'),
  ('appointments.create',     '创建预约',       'appointments'),
  ('appointments.edit',       '编辑预约',       'appointments'),
  -- 预留：订单模块
  ('orders.view',           '查看订单',       'orders'),
  ('orders.create',         '创建订单',       'orders'),
  ('orders.edit',           '编辑订单',       'orders'),
  -- 预留：财务模块
  ('finance.view',          '查看财务',       'finance'),
  ('finance.edit',          '编辑财务',       'finance')
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- 角色权限分配
-- ============================================================

-- Boss：全部权限
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'boss'
ON CONFLICT DO NOTHING;

-- Manager：除角色编辑外的大部分管理权限
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'manager'
  AND p.code NOT IN ('roles.edit')
ON CONFLICT DO NOTHING;

-- Sales
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'sales'
  AND p.code IN (
    'dashboard.view', 'customers.view', 'customers.create', 'customers.edit',
    'appointments.view', 'appointments.create', 'appointments.edit',
    'orders.view', 'orders.create', 'orders.edit',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- Photographer
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'photographer'
  AND p.code IN (
    'dashboard.view', 'appointments.view', 'orders.view',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- Makeup
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'makeup'
  AND p.code IN (
    'dashboard.view', 'appointments.view', 'orders.view',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- Editor
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'editor'
  AND p.code IN (
    'dashboard.view', 'orders.view', 'orders.edit',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- Finance
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'finance'
  AND p.code IN (
    'dashboard.view', 'orders.view', 'finance.view', 'finance.edit',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- Dress Manager
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code = 'dress_manager'
  AND p.code IN (
    'dashboard.view', 'orders.view',
    'settings.profile', 'settings.password'
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- 自动创建 profile 的触发器（管理员在 Dashboard 创建用户时）
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role_id UUID;
BEGIN
  SELECT id INTO default_role_id FROM public.roles WHERE code = 'sales' LIMIT 1;

  INSERT INTO public.profiles (id, email, full_name, role_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(
      (SELECT id FROM public.roles WHERE code = NEW.raw_user_meta_data->>'role_code' LIMIT 1),
      default_role_id
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 更新 updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 辅助函数：获取当前用户权限列表
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_my_permissions()
RETURNS TEXT[] AS $$
  SELECT ARRAY_AGG(DISTINCT p.code)
  FROM public.profiles pr
  JOIN public.role_permissions rp ON rp.role_id = pr.role_id
  JOIN public.permissions p ON p.id = rp.permission_id
  WHERE pr.id = auth.uid() AND pr.is_active = true;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================
-- Row Level Security
-- ============================================================
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;

-- 所有已登录用户可读角色和权限（用于 UI 展示）
CREATE POLICY "roles_read" ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "permissions_read" ON public.permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "role_permissions_read" ON public.role_permissions FOR SELECT TO authenticated USING (true);

-- profiles：自己可读自己；有 employees.view 权限可读全部
CREATE POLICY "profiles_read_own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR 'employees.view' = ANY(public.get_my_permissions()));

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- login_logs：有权限者可读；任何人可插入自己的登录记录
CREATE POLICY "login_logs_read" ON public.login_logs
  FOR SELECT TO authenticated
  USING ('login_logs.view' = ANY(public.get_my_permissions()));

CREATE POLICY "login_logs_insert" ON public.login_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

-- 允许匿名插入失败登录（可选，通过 service role 更安全）
CREATE POLICY "login_logs_insert_anon" ON public.login_logs
  FOR INSERT TO anon
  WITH CHECK (success = false);
