-- 销售/店长前台需查看收款与日报；统一财务管理菜单权限
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r, public.permissions p
WHERE r.code IN ('sales', 'manager')
  AND p.code IN ('finance.view', 'finance.edit')
ON CONFLICT DO NOTHING;
