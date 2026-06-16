-- ============================================================
-- 员工管理增强：管理员可编辑员工、触发器支持手机号
-- 在 Supabase SQL Editor 中执行
-- ============================================================

-- 更新触发器：创建用户时同步手机号
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role_id UUID;
BEGIN
  SELECT id INTO default_role_id FROM public.roles WHERE code = 'sales' LIMIT 1;

  INSERT INTO public.profiles (id, email, full_name, phone, role_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'phone',
    COALESCE(
      (SELECT id FROM public.roles WHERE code = NEW.raw_user_meta_data->>'role_code' LIMIT 1),
      default_role_id
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 管理员可编辑员工（停用/启用、修改资料）
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING ('employees.edit' = ANY(public.get_my_permissions()))
  WITH CHECK ('employees.edit' = ANY(public.get_my_permissions()));
