import { useEffect, useState } from 'react'

export const PAGE_SIZE = 30

export function useClientPagination<T>(items: T[], pageSize = PAGE_SIZE, resetKey = '') {
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(1)
  }, [resetKey, items.length])

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = items.slice((safePage - 1) * pageSize, safePage * pageSize)

  return { page: safePage, setPage, paged, totalPages, total, pageSize }
}
