import { supabase } from './supabase'

/** 与架构文档一致的 Storage Bucket 名称 */
export const STORAGE_BUCKETS = {
  packageImages: 'package-images',
  dressImages: 'dress-images',
  customerContracts: 'customer-contracts',
  rawPhotoLinks: 'raw-photo-links',
  editedPhotoLinks: 'edited-photo-links',
  deliveryFiles: 'delivery-files',
  staffAvatars: 'staff-avatars',
  shopAssets: 'shop-assets',
} as const

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS]

/**
 * 上传文件到 Supabase Storage，返回公开 URL。
 * 大量高清照片建议存 Google Drive / R2 等，数据库只保存外链。
 */
export async function uploadFile(
  bucket: StorageBucket,
  path: string,
  file: File
): Promise<string> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

/** 获取 Storage 文件的公开 URL（不上传） */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
