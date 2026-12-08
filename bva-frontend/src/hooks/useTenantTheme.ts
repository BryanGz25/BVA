import { DOCUMENT } from '@angular/common'
import { DestroyRef, effect, inject, signal } from '@angular/core'
import { fetchTenantTheme } from '../services/tenantService'
import { buildAccentPalette, safeLogoUrl } from '../utils/accentColor'
import { IS_BROWSER } from '../utils/browser'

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
 * acento por defecto del tema (styles.css).
 */
export function useTenantTheme(slug: string) {
  const state = signal<TenantState>({ tenant: null, status: 'loading' })
  const controller = new AbortController()
  inject(DestroyRef).onDestroy(() => controller.abort())

  // La marca se pide en el navegador; el HTML prerenderizado usa el acento por defecto del tema.
  if (IS_BROWSER) fetchTenantTheme(slug, { signal: controller.signal })
    .then((data) => {
      if (controller.signal.aborted) return
      state.set({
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
      if (!controller.signal.aborted) state.set({ tenant: null, status: 'error' })
    })

  const document = inject(DOCUMENT)
  effect((onCleanup) => {
    const primaryColor = state().tenant?.primaryColor
    if (!primaryColor) return
    const root = document.documentElement.style
    const palette = buildAccentPalette(primaryColor)
    Object.entries(palette).forEach(([name, value]) => root.setProperty(name, value))
    onCleanup(() => Object.keys(palette).forEach((name) => root.removeProperty(name)))
  })

  return state.asReadonly()
}
