import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchPublicSite, sendSiteLead, type PublicSite } from '../services/siteService'
import type { SiteLeadValues } from './useSiteLead'

/**
 * Página pública real de una empresa: carga sus datos de la API y prepara el envío de las
 * solicitudes de sus clientes a esa empresa. Si no existe o está suspendida, responde «no encontrada».
 */
export function useTenantSite(slug: () => string) {
  const status = signal<'loading' | 'ok' | 'notFound' | 'error'>('loading')
  const data = signal<PublicSite | null>(null)

  effect((onCleanup) => {
    const current = slug()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    status.set('loading')
    fetchPublicSite(current, controller.signal)
      .then((site) => {
        data.set(site)
        status.set('ok')
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        status.set(e instanceof HttpError && e.status === 404 ? 'notFound' : 'error')
      })
  })

  const send = (values: SiteLeadValues) => sendSiteLead(slug(), values)
  return { status: status.asReadonly(), data: data.asReadonly(), send }
}
