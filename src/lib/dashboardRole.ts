export type DashboardRoleView = 'full' | 'photographer' | 'makeup' | 'editor' | 'finance' | 'dress'

const FIELD_STAFF: Record<string, DashboardRoleView> = {
  photographer: 'photographer',
  makeup: 'makeup',
  editor: 'editor',
  finance: 'finance',
  dress_manager: 'dress',
}

export function getDashboardRoleView(roleCode?: string | null): DashboardRoleView {
  if (!roleCode) return 'full'
  return FIELD_STAFF[roleCode] ?? 'full'
}

export function shouldFilterShootsToSelf(view: DashboardRoleView): boolean {
  return view === 'photographer' || view === 'makeup'
}
