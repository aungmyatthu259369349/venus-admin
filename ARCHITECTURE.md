# 影楼后台管理系统 — 架构说明

## 技术栈

| 层 | 技术 | 职责 |
|---|---|---|
| 前端 | React + Vite + TypeScript + Tailwind | 管理界面、路由、三语 i18n |
| 认证 | Supabase Auth | 登录、忘记密码、Session |
| 数据库 | Supabase PostgreSQL | 业务数据、RLS 行级权限 |
| 文件 | Supabase Storage + 外链 | 小图/合同存 Storage；高清图存 Drive/R2 等，库中只存链接 |
| 函数 | Supabase Edge Functions | 员工账号创建 |
| 部署 | Netlify | 静态站点 + SPA 路由 |

---

## 三、数据表设计（与实现对齐）

| 架构文档表名 | 实际 PostgreSQL 表 | 说明 |
|---|---|---|
| `profiles` | `profiles` | 员工资料 |
| `roles` | `roles` + `permissions` + `role_permissions` | 角色权限 |
| `customers` | `customers` | 客户 |
| `customer_followups` | `customer_follow_ups` | 跟进记录；视图 `customer_followups` |
| `packages` | `packages` | 套餐 |
| `orders` | `orders` | 订单 |
| `payments` | `order_payments` | 订金/尾款；视图 `payments` |
| `appointments` | `appointments` | 预约排期 |
| `dresses` | `dresses` | 礼服 |
| `dress_bookings` | `dress_reservations` | 礼服预约/出租；视图 `dress_bookings` |
| `shoot_tasks` | `shoot_tasks` | 拍摄任务 |
| `photo_selections` | `photo_selections` | 选片 |
| `editing_tasks` | `editing_tasks` | 修图 |
| `deliveries` | `delivery_tasks` | 成品交付；视图 `deliveries` |
| `expenses` | `expenses` | 支出记录 |
| `notifications` | `notifications` | 通知记录 |
| `settings` | `shop_settings` | 系统设置；视图 `settings` |

额外表：`finance_transactions`（退款/押金/赔偿/提成）、`promotions`、`coupons`、`customer_reminders`、`dress_cleaning_logs`、`login_logs`

### 迁移执行顺序

```
001_auth_permissions.sql
002_employee_management.sql
003_customers_orders.sql
004_packages_schedules_dresses.sql
005_dresses_workflow.sql
006_delivery_finance_marketing_settings.sql
007_schema_alignment_storage.sql
```

---

## 四、Supabase Storage Buckets

| Bucket | 用途 | 公开 |
|---|---|---|
| `package-images` | 套餐封面 | 是 |
| `dress-images` | 礼服缩略图 | 是 |
| `customer-contracts` | 合同 PDF/扫描件 | 否 |
| `raw-photo-links` | 底片元数据/小文件 | 否 |
| `edited-photo-links` | 精修元数据/小文件 | 否 |
| `delivery-files` | 交付清单等小文件 | 否 |
| `staff-avatars` | 员工头像 | 是 |
| `shop-assets` | Logo 等店铺素材 | 是 |

**高清照片策略**：大量原片/精修图建议存 Google Drive、Dropbox、Cloudflare R2、Backblaze B2；数据库字段（`raw_photos_url`、`retouched_url`、`cloud_link`）只保存外链。

前端上传工具：`src/lib/storage.ts`

---

## 五、Netlify 前端路由

| 路径 | 页面 | 权限 |
|---|---|---|
| `/login` | 登录 | 公开 |
| `/dashboard` | 仪表盘 | `dashboard.view` |
| `/customers` | 客户列表 | `customers.view` |
| `/customers/:id` | 客户详情 | `customers.view` |
| `/orders` | 订单列表 | `orders.view` |
| `/orders/:id` | 订单详情 | `orders.view` |
| `/appointments` | 预约排期 | `appointments.view` |
| `/packages` | 套餐 | `packages.view` |
| `/dresses` | 礼服 | `dresses.view` |
| `/shoot-tasks` | 拍摄任务 | `shoot_tasks.view` |
| `/photo-selection` | 选片 | `selection.view` |
| `/editing` | 修图 | `editing.view` |
| `/delivery` | 成品交付 | `delivery.view` |
| `/finance/payments` | 收款记录 | `finance.view` |
| `/finance/expenses` | 支出记录 | `finance.view` |
| `/staff` | 员工管理 | `employees.view` |
| `/marketing` | 营销 | `marketing.view` |
| `/settings` | 设置首页 | 登录即可 |
| `/settings/shop` | 店铺设置 | `settings.shop` |

兼容旧路径（自动跳转）：`/schedule` → `/appointments`，`/selection` → `/photo-selection`，`/admin/employees` → `/staff`

---

## 六、第一版 MVP 状态

| # | 模块 | 状态 |
|---|---|---|
| 1 | 登录 / 权限 | ✅ 已完成 |
| 2 | Dashboard | ✅ 已完成 |
| 3 | 客户管理 | ✅ 已完成 |
| 4 | 套餐管理 | ✅ 已完成 |
| 5 | 订单管理 | ✅ 已完成 |
| 6 | 预约排期 | ✅ 已完成 |
| 7 | 礼服管理 | ✅ 已完成 |
| 8 | 收款记录 | ✅ 已完成 |
| 9 | 修图进度 | ✅ 已完成 |
| 10 | 成品交付 | ✅ 已完成 |

**MVP 已可交付影楼试用。** 营销、支出、通知等为增强模块，可后续迭代。

---

## 八、核心业务流程

```
客户咨询 → 新增客户 → 创建订单 → 收订金
    → 预约拍摄日期 → 分配摄影师/化妆师 → 拍摄完成
    → 客户选片 → 分配修图师 → 修图完成
    → 收尾款 → 交付照片/相册 → 订单完成
```

对应系统模块：

1. **客户** `/customers` — 建档、跟进
2. **订单** `/orders` — 创建、状态流转
3. **收款** `/finance/payments` — 订金、尾款
4. **预约** `/appointments` — 排期、冲突检测
5. **拍摄** `/shoot-tasks` — 任务分配、底片链接
6. **选片** `/photo-selection` — 客户选片、加选费
7. **修图** `/editing` — 进度、精修链接
8. **交付** `/delivery` — 相册/USB/云盘、快递状态

---

## 部署步骤

### Supabase
1. SQL Editor 按顺序执行 `001` ~ `007` 迁移
2. 部署 Edge Function：`supabase functions deploy create-employee`
3. Auth URL Configuration 填入 Netlify 域名
4. 创建首个老板账号（`role_code: boss`）

### 本地
```bash
cp .env.example .env
npm install
npm run dev
```

### Netlify
- Build: `npm run build`
- Publish: `dist`
- 环境变量：`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`

---

## 项目目录

```
studio-admin/
├── supabase/migrations/     # 001-007 数据库迁移
├── supabase/functions/      # create-employee
├── src/
│   ├── config/              # 权限、导航
│   ├── lib/                 # API 层（customers, orders, storage…）
│   ├── pages/               # 各业务页面
│   ├── components/          # 表单、详情弹窗
│   ├── i18n/locales/        # zh / en / my
│   └── routes/              # 路由 + 权限守卫
└── netlify.toml
```
