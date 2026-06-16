import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

interface RoleRouteProps {
  permission?: string
  permissions?: string[]
  /** 满足任一权限即可 */
  anyOf?: boolean
}

export function RoleRoute({ permission, permissions, anyOf = false }: RoleRouteProps) {
  const { hasPermission, loading } = useAuth()

  if (loading) return null

  const codes = permission ? [permission] : (permissions ?? [])
  const allowed = anyOf
    ? codes.some((c) => hasPermission(c))
    : codes.every((c) => hasPermission(c))

  if (!allowed) return <Navigate to="/dashboard" replace />

  return <Outlet />
}
