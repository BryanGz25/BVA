import { computed, effect, signal, untracked } from '@angular/core'
import { PATHS } from '../routing/paths'
import { useLocation } from './useRouter'
import { useScrolled } from './useScrolled'
import { IS_BROWSER } from '../utils/browser'

/**
 * Estado del encabezado: menú móvil abierto o cerrado y si el encabezado va sólido.
 * Se cierra al cambiar de página, con Escape y al pasar a pantalla ancha.
 */
export function useSiteHeader() {
  const { pathname } = useLocation()
  const scrolled = useScrolled(24)
  const open = signal(false)
  const close = () => open.set(false)
  const toggle = () => open.update((value) => !value)

  // Al cambiar de página el menú móvil se cierra solo.
  effect(() => {
    pathname()
    untracked(close)
  })

  // Escape cierra el menú; al pasar a pantalla ancha también.
  effect((onCleanup) => {
    if (!open() || !IS_BROWSER) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    const wide = window.matchMedia('(min-width: 861px)')
    const onWide = (event: MediaQueryListEvent) => event.matches && close()
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    onCleanup(() => {
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    })
  })

  const solid = computed(() => scrolled() || open() || pathname() !== PATHS.home)
  return { open: open.asReadonly(), solid, close, toggle }
}
