import { effect, signal, untracked } from '@angular/core'

/**
 * Estado del menú de secciones: en computadora todos los grupos arrancan abiertos y cada uno se
 * puede cerrar por su cuenta (si se entra a una sección de un grupo cerrado, ese grupo se abre);
 * en celular, si la cuadrícula de secciones está desplegada.
 */
export function useSidebarMenu(activeGroup: () => string | undefined) {
  const closed = signal<ReadonlySet<string>>(new Set())
  const menuOpen = signal(false)
  effect(() => {
    const group = activeGroup()
    if (group && untracked(closed).has(group)) closed.update((set) => without(set, group))
  })
  return {
    isOpen: (group: string | undefined) => !group || !closed().has(group),
    toggleGroup: (group: string) => closed.update((set) => (set.has(group) ? without(set, group) : new Set(set).add(group))),
    menuOpen: menuOpen.asReadonly(),
    toggleMenu: () => menuOpen.update((open) => !open),
    closeMenu: () => menuOpen.set(false),
  }
}

function without(set: ReadonlySet<string>, group: string): ReadonlySet<string> {
  const next = new Set(set)
  next.delete(group)
  return next
}
