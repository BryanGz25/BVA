import { useState } from 'react'

/**
 * Estado del menú de secciones: en computadora todos los grupos arrancan abiertos y cada uno se
 * puede cerrar por su cuenta (si se entra a una sección de un grupo cerrado, ese grupo se abre);
 * en celular, si la cuadrícula de secciones está desplegada.
 */
export function useSidebarMenu(activeGroup: string | undefined) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set())
  const [seenGroup, setSeenGroup] = useState(activeGroup)
  const [menuOpen, setMenuOpen] = useState(false)
  if (seenGroup !== activeGroup) {
    setSeenGroup(activeGroup)
    if (activeGroup && closed.has(activeGroup)) setClosed((set) => without(set, activeGroup))
  }
  return {
    isOpen: (group: string | undefined) => !group || !closed.has(group),
    toggleGroup: (group: string) => setClosed((set) => (set.has(group) ? without(set, group) : new Set(set).add(group))),
    menuOpen,
    toggleMenu: () => setMenuOpen((open) => !open),
    closeMenu: () => setMenuOpen(false),
  }
}

function without(set: ReadonlySet<string>, group: string): ReadonlySet<string> {
  const next = new Set(set)
  next.delete(group)
  return next
}
