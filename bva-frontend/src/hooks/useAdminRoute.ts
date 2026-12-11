import { computed } from '@angular/core'
import { useLocation, useNavigate } from './useRouter'
import { adminUrl, parseAdminPath } from '../routing/paths'

/**
 * Sección del panel de BVA según la URL (/admin/pagos?filtro=…). Así recargar, el botón «atrás» y
 * los enlaces compartidos llevan al mismo lugar. Se llama en un contexto de inyección.
 */
export function useAdminRoute() {
  const location = useLocation()
  const navigate = useNavigate()
  const parsed = computed(() => parseAdminPath(location.pathname()))
  const section = computed(() => parsed().section)
  const filter = computed(() => new URLSearchParams(location.search()).get('filtro') ?? undefined)
  /** Elemento abierto de la sección (p. ej. la empresa 7 en /admin/empresas/7). */
  const id = computed(() => parsed().id)
  const open = (tab: string, value?: string) => navigate(adminUrl(tab, undefined, value))
  const openItem = (tab: string, itemId?: string | number) => navigate(adminUrl(tab, itemId))
  return { section, filter, id, open, openItem }
}
