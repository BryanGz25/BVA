import { computed, signal } from '@angular/core'

/** Filas por página en las tablas del panel. */
export const PAGE_SIZE = 8

/**
 * Divide una lista en páginas. Si la lista se achica (por un filtro o búsqueda), la página
 * actual se ajusta sola a la última que exista.
 */
export function usePagination<T>(items: () => readonly T[], pageSize = PAGE_SIZE) {
  const requested = signal(1)
  const pages = computed(() => Math.max(1, Math.ceil(items().length / pageSize)))
  const page = computed(() => Math.min(requested(), pages()))
  const start = computed(() => (page() - 1) * pageSize)
  return {
    page,
    pages,
    setPage: (n: number) => requested.set(n),
    visible: computed(() => items().slice(start(), start() + pageSize)),
    from: computed(() => (items().length === 0 ? 0 : start() + 1)),
    to: computed(() => Math.min(start() + pageSize, items().length)),
    total: computed(() => items().length),
  }
}
