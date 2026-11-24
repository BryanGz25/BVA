import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { useScrolled } from './useScrolled'

/**
 * Estado del encabezado: menú móvil abierto o cerrado y si el encabezado va sólido.
 * Se cierra al cambiar de página, con Escape y al pasar a pantalla ancha.
 */
export function useSiteHeader() {
  const { pathname } = useLocation()
  const scrolled = useScrolled(24)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const toggle = useCallback(() => setOpen((value) => !value), [])

  // Al cambiar de página el menú móvil se cierra solo.
  useEffect(() => {
    close()
  }, [pathname, close])

  // Escape cierra el menú; al pasar a pantalla ancha también.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    const wide = window.matchMedia('(min-width: 861px)')
    const onWide = (event: MediaQueryListEvent) => event.matches && close()
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open, close])

  const solid = scrolled || open || pathname !== PATHS.home
  return { open, solid, close, toggle }
}
