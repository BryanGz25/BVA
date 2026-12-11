/** Agrupa las secciones de un menú por su `group`, en el orden en que llegan (funciones puras). */

export type SidebarTab<T extends string> = { id: T; label: string; group?: string }
export type SidebarGroup<T extends string> = { group?: string; items: SidebarTab<T>[] }

/** Secciones seguidas con el mismo grupo quedan juntas; sin grupo forman un bloque sin título. */
export function groupTabs<T extends string>(tabs: readonly SidebarTab<T>[]): SidebarGroup<T>[] {
  const groups: SidebarGroup<T>[] = []
  for (const tab of tabs) {
    const last = groups.at(-1)
    if (last && last.group === tab.group) last.items.push(tab)
    else groups.push({ group: tab.group, items: [tab] })
  }
  return groups
}
