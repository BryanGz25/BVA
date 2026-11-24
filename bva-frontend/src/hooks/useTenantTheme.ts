import { useEffect, useMemo, useState } from 'react'
import { fetchTenantTheme } from '../services/tenantService'
import { buildAccentPalette, safeLogoUrl } from '../utils/accentColor'

export type TenantInfo = {
  slug: string
  name: string
  primaryColor: string
  logoUrl: string | null
}

export type TenantState = {
  tenant: TenantInfo | null
  status: 'loading' | 'ready' | 'error'
}

/**
 * Carga la marca del cliente e inyecta sus variables de acento en <html>.
 * Solo se escriben variables --accent-*: el fondo (--color-ink) y los textos base no cambian,
 * así el sitio sigue en modo oscuro con cualquier marca. Si la carga falla, queda el
 * acento por defecto del tema (index.css).
 */
export function useTenantTheme(slug: string): TenantState {
  const [state, setState] = useState<TenantState>({ tenant: null, status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchTenantTheme(slug, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setState({
          tenant: {
            slug: data.slug,
            name: data.name,
            primaryColor: data.primaryColor,
            logoUrl: safeLogoUrl(data.logoUrl),
          },
          status: 'ready',
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ tenant: null, status: 'error' })
      })
    return () => controller.abort()
  }, [slug])

  const primaryColor = state.tenant?.primaryColor
  useEffect(() => {
    if (!primaryColor) return undefined
    const root = document.documentElement.style
    const palette = buildAccentPalette(primaryColor)
    Object.entries(palette).forEach(([name, value]) => root.setProperty(name, value))
    return () => Object.keys(palette).forEach((name) => root.removeProperty(name))
  }, [primaryColor])

  return useMemo(() => state, [state])
}
