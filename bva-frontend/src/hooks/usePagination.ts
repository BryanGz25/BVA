import { useState } from 'react'

/** Filas por página en las tablas del panel. */
export const PAGE_SIZE = 8

/**
 * Divide una lista en páginas. Si la lista se achica (por un filtro o búsqueda), la página
 * actual se ajusta sola a la última que exista.
 */
export function usePagination<T>(items: readonly T[], pageSize = PAGE_SIZE) {
  const [requested, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.min(requested, pages)
  const start = (page - 1) * pageSize

  return {
    page,
    pages,
    setPage,
    visible: items.slice(start, start + pageSize),
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, items.length),
    total: items.length,
  }
}
