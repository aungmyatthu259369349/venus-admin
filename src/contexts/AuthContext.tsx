import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/database'

interface AuthState {
  session: Session | null
  user: User | null
  profile: Profile | null
  permissions: string[]
  loading: boolean
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: string | null }>
  updatePassword: (password: string) => Promise<{ error: string | null }>
  hasPermission: (code: string) => boolean
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, role:roles(*)')
    .eq('id', userId)
    .single()

  if (error) return null
  return data as Profile
}

async function fetchPermissions(): Promise<string[]> {
  const { data, error } = await supabase.rpc('get_my_permissions')
  if (error) return []
  return data ?? []
}

async function logLogin(email: string, userId: string | null, success: boolean) {
  await supabase.from('login_logs').insert({
    email,
    user_id: userId,
    user_agent: navigator.userAgent,
    success,
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    profile: null,
    permissions: [],
    loading: true,
  })

  const loadUserData = useCallback(async (user: User | null) => {
    if (!user) {
      setState((s) => ({ ...s, profile: null, permissions: [], loading: false }))
      return
    }
    const [profile, permissions] = await Promise.all([
      fetchProfile(user.id),
      fetchPermissions(),
    ])
    setState((s) => ({ ...s, profile, permissions, loading: false }))
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setState((s) => ({
        ...s,
        session,
        user: session?.user ?? null,
      }))
      loadUserData(session?.user ?? null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setState((s) => ({
          ...s,
          session,
          user: session?.user ?? null,
          loading: !!session,
        }))
        await loadUserData(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [loadUserData])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      await logLogin(email, null, false)
      return { error: error.message }
    }

    const profile = await fetchProfile(data.user.id)
    if (!profile?.is_active) {
      await supabase.auth.signOut()
      await logLogin(email, data.user.id, false)
      return { error: 'account_disabled' }
    }

    await logLogin(email, data.user.id, true)
    return { error: null }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    return { error: error?.message ?? null }
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password })
    return { error: error?.message ?? null }
  }, [])

  const hasPermission = useCallback(
    (code: string) => state.permissions.includes(code),
    [state.permissions]
  )

  const refreshProfile = useCallback(async () => {
    if (state.user) await loadUserData(state.user)
  }, [state.user, loadUserData])

  const value = useMemo(
    () => ({
      ...state,
      signIn,
      signOut,
      resetPassword,
      updatePassword,
      hasPermission,
      refreshProfile,
    }),
    [state, signIn, signOut, resetPassword, updatePassword, hasPermission, refreshProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return ctx
}
