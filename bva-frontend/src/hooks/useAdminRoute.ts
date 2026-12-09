import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { adminUrl, parseAdminPath } from '../routing/paths'

/**
 * Sección del panel de BVA según la URL (/admin/empresas/7?filtro=…). Así recargar, el botón
 * «atrás» y los enlaces compartidos llevan al mismo lugar.
 */
export function useAdminRoute() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const { section, id } = parseAdminPath(pathname)
  const filter = new URLSearchParams(search).get('filtro') ?? undefined
  /** Aviso de un paso anterior (p. ej. «Empresa creada»), que viaja con la navegación. */
  const notice = typeof (state as { notice?: unknown } | null)?.notice === 'string' ? (state as { notice: string }).notice : ''

  const open = useCallback((tab: string, value?: string) => navigate(adminUrl(tab, undefined, value)), [navigate])
  const openItem = useCallback(
    (tab: string, itemId?: string | number, message?: string) => navigate(adminUrl(tab, itemId), message ? { state: { notice: message } } : undefined),
    [navigate],
  )
  return { section, id, filter, notice, open, openItem }
}
