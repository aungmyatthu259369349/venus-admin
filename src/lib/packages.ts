import { supabase } from './supabase'
import type { Package } from '../types/business'

export type PackageInput = Omit<Package, 'id' | 'created_at' | 'updated_at'>

export async function fetchPackages(): Promise<Package[]> {
  const { data, error } = await supabase.from('packages').select('*').order('sort_order')
  if (error) throw error
  return data ?? []
}

export async function createPackage(input: Partial<PackageInput>): Promise<Package> {
  const { data, error } = await supabase.from('packages').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updatePackage(id: string, input: Partial<PackageInput>): Promise<void> {
  const { error } = await supabase.from('packages').update(input).eq('id', id)
  if (error) throw error
}

export async function togglePackageActive(id: string, isActive: boolean): Promise<void> {
  await updatePackage(id, { is_active: isActive })
}

export async function togglePackageHot(id: string, isHot: boolean): Promise<void> {
  await updatePackage(id, { is_hot: isHot })
}
