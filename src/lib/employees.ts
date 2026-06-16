import { supabase } from './supabase'

export interface CreateEmployeeInput {
  email: string
  password: string
  full_name: string
  phone?: string
  role_code: string
  job_title?: string
  hire_date?: string
  staff_notes?: string
}

export interface CreateEmployeeResult {
  success: boolean
  user?: {
    id: string
    email: string
    full_name: string
    role_code: string
  }
  error?: string
}

export async function createEmployee(
  input: CreateEmployeeInput
): Promise<CreateEmployeeResult> {
  const { data, error } = await supabase.functions.invoke('create-employee', {
    body: input,
  })

  if (error) {
    return { success: false, error: error.message }
  }

  if (data?.error) {
    return { success: false, error: data.error }
  }

  return { success: true, user: data.user }
}
