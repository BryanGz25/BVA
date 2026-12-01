import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ANALYTICS } from '../config/site'
import { PRIVATE_PATHS } from '../config/routes'
import { loadAnalytics, type AnalyticsConfig } from '../services/analyticsService'

export const CONSENT_KEY = 'bva:analitica'
export type Consent = 'si' | 'no' | null

const readConsent = (): Consent => {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'si' || value === 'no' ? value : null
  } catch {
    return null
  }
}

/** Borra la decisión y recarga: así deja de correr lo ya descargado y se vuelve a preguntar. */
export function resetConsent() {
  try {
    window.localStorage.removeItem(CONSENT_KEY)
  } catch {
    // Sin almacenamiento no había decisión guardada.
  }
  window.location.reload()
}

/**
 * Consentimiento de analítica. Sin proveedor configurado no hace nada. La analítica solo se
 * descarga si la persona aceptó, y nunca empieza en las áreas privadas.
 */
export function useAnalyticsConsent(config: AnalyticsConfig | null = ANALYTICS) {
  const { pathname } = useLocation()
  const [consent, setConsent] = useState<Consent>(readConsent)

  useEffect(() => {
    if (config && consent === 'si' && !PRIVATE_PATHS.includes(pathname)) loadAnalytics(config)
  }, [config, consent, pathname])

  const decide = useCallback((value: 'si' | 'no') => {
    setConsent(value)
    try {
      window.localStorage.setItem(CONSENT_KEY, value)
    } catch {
      // Sin almacenamiento: la decisión vale solo para esta visita.
    }
  }, [])

  return {
    asking: Boolean(config) && consent === null,
    accept: useCallback(() => decide('si'), [decide]),
    reject: useCallback(() => decide('no'), [decide]),
  }
}
