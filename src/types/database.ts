export type RoleCode =
  | 'boss'
  | 'manager'
  | 'sales'
  | 'photographer'
  | 'makeup'
  | 'editor'
  | 'finance'
  | 'dress_manager'

export interface Role {
  id: string
  code: RoleCode
  name: string
  description: string | null
}

export interface Permission {
  id: string
  code: string
  name: string
  module: string
}

export interface Profile {
  id: string
  email: string
  full_name: string
  phone: string | null
  role_id: string
  job_title: string | null
  hire_date: string | null
  staff_notes: string | null
  is_active: boolean
  avatar_url: string | null
  created_at: string
  updated_at: string
  role?: Role
}

export interface LoginLog {
  id: string
  user_id: string | null
  email: string
  ip_address: string | null
  user_agent: string | null
  success: boolean
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      roles: {
        Row: Role
        Insert: { code: string; name: string; description?: string | null }
        Update: Partial<Role>
        Relationships: []
      }
      permissions: {
        Row: Permission
        Insert: { code: string; name: string; module: string }
        Update: Partial<Permission>
        Relationships: []
      }
      role_permissions: {
        Row: { role_id: string; permission_id: string }
        Insert: { role_id: string; permission_id: string }
        Update: Partial<{ role_id: string; permission_id: string }>
        Relationships: []
      }
      profiles: {
        Row: Profile
        Insert: {
          id: string
          email: string
          full_name: string
          role_id: string
          phone?: string | null
          is_active?: boolean
          avatar_url?: string | null
        }
        Update: Partial<Profile>
        Relationships: []
      }
      login_logs: {
        Row: LoginLog
        Insert: {
          email: string
          user_id?: string | null
          ip_address?: string | null
          user_agent?: string | null
          success?: boolean
        }
        Update: Partial<LoginLog>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      get_my_permissions: {
        Args: Record<string, never>
        Returns: string[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
