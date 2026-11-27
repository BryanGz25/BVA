import { useMemo, useState } from 'react'
import { modularPlan, type PlanModule } from '../content/es'

export type ModuleFilter = 'todos' | 'sugeridos' | 'activos' | PlanModule['group']

/**
 * Filtro de la lista de módulos: todos, sugeridos para su rubro, los activos o un grupo.
 * Devuelve las pestañas con cuántos módulos tiene cada una y la lista filtrada.
 */
export function useModuleFilter(active: readonly string[], suggested: readonly string[]) {
  const [filter, setFilter] = useState<ModuleFilter>(suggested.length ? 'sugeridos' : 'todos')

  const tabs = useMemo(() => {
    const count = (f: ModuleFilter) =>
      modularPlan.modules.filter((m) => matches(m, f, active, suggested)).length
    const fixed = (['todos', 'sugeridos', 'activos'] as const).map((id) => ({
      id,
      label: modularPlan.guide.filters[id],
      count: count(id),
    }))
    const groups = (Object.keys(modularPlan.groups) as PlanModule['group'][]).map((id) => ({
      id,
      label: modularPlan.groups[id],
      count: count(id),
    }))
    return [...fixed, ...groups].filter((t) => t.id === 'todos' || t.count > 0)
  }, [active, suggested])

  const modules = modularPlan.modules.filter((m) => matches(m, filter, active, suggested))
  return { filter, setFilter, tabs, modules }
}

function matches(
  m: PlanModule,
  f: ModuleFilter,
  active: readonly string[],
  suggested: readonly string[],
): boolean {
  if (f === 'todos') return true
  if (f === 'sugeridos') return suggested.includes(m.id)
  if (f === 'activos') return active.includes(m.id)
  return m.group === f
}
