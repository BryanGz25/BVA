import { useCallback, useEffect, useState } from 'react'
import { HttpError } from '../services/httpClient'
import { fetchPublicSite, sendSiteLead, type PublicSite } from '../services/siteService'
import type { SiteLeadValues } from './useSiteLead'

/**
 * Página pública real de una empresa: carga sus datos de la API y prepara el envío de las
 * solicitudes de sus clientes a esa empresa. Si no existe o está suspendida, responde «no encontrada».
 */
export function useTenantSite(slug: string) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'notFound' | 'error'>('loading')
  const [data, setData] = useState<PublicSite | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')
    fetchPublicSite(slug, controller.signal)
      .then((site) => {
        setData(site)
        setStatus('ok')
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        setStatus(e instanceof HttpError && e.status === 404 ? 'notFound' : 'error')
      })
    return () => controller.abort()
  }, [slug])

  const send = useCallback((values: SiteLeadValues) => sendSiteLead(slug, values), [slug])
  return { status, data, send }
}
