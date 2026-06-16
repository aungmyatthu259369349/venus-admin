import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface CreateEmployeeBody {
  email: string
  password: string
  full_name: string
  phone?: string
  role_code: string
  job_title?: string
  hire_date?: string
  staff_notes?: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return json({ error: '未登录' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) {
      return json({ error: '身份验证失败' }, 401)
    }

    const { data: permissions, error: permError } = await userClient.rpc('get_my_permissions')
    if (permError) {
      return json({ error: '权限检查失败' }, 403)
    }
    if (!permissions?.includes('employees.create')) {
      return json({ error: '没有新增员工的权限' }, 403)
    }

    const body: CreateEmployeeBody = await req.json()
    const { email, password, full_name, phone, role_code, job_title, hire_date, staff_notes } = body

    if (!email || !password || !full_name || !role_code) {
      return json({ error: '请填写所有必填项' }, 400)
    }
    if (password.length < 6) {
      return json({ error: '密码至少 6 位' }, 400)
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    const { data: role, error: roleError } = await adminClient
      .from('roles')
      .select('code')
      .eq('code', role_code)
      .single()

    if (roleError || !role) {
      return json({ error: '无效的角色' }, 400)
    }

    // 只有老板能创建老板账号
    if (role_code === 'boss') {
      const { data: callerProfile } = await adminClient
        .from('profiles')
        .select('role:roles(code)')
        .eq('id', user.id)
        .single()

      const callerRole = (callerProfile?.role as { code: string } | null)?.code
      if (callerRole !== 'boss') {
        return json({ error: '只有老板可以创建老板账号' }, 403)
      }
    }

    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: full_name.trim(),
        role_code,
        phone: phone?.trim() || null,
      },
    })

    if (createError) {
      const msg = createError.message.includes('already been registered')
        ? '该邮箱已被注册'
        : createError.message
      return json({ error: msg }, 400)
    }

    const profilePatch: Record<string, string | null> = {}
    if (job_title?.trim()) profilePatch.job_title = job_title.trim()
    if (hire_date) profilePatch.hire_date = hire_date
    if (staff_notes?.trim()) profilePatch.staff_notes = staff_notes.trim()
    if (Object.keys(profilePatch).length > 0) {
      await adminClient.from('profiles').update(profilePatch).eq('id', newUser.user.id)
    }

    return json({
      success: true,
      user: {
        id: newUser.user.id,
        email: newUser.user.email,
        full_name: full_name.trim(),
        role_code,
      },
    })
  } catch (err) {
    return json({ error: (err as Error).message || '服务器错误' }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
