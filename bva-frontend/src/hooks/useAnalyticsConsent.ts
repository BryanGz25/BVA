import { effect, signal } from '@angular/core'
import { ANALYTICS } from '../config/site'
import { PRIVATE_PATHS, normalize } from '../config/routes'
import { loadAnalytics, type AnalyticsConfig } from '../services/analyticsService'
import { readStorage, removeStorage, writeStorage } from '../utils/storage'
import { useLocation } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

export const CONSENT_KEY = 'bva:analitica'
export type Consent = 'si' | 'no' | null

const readConsent = (): Consent => {
  const value = readStorage(CONSENT_KEY)
  return value === 'si' || value === 'no' ? value : null
}

/** Borra la decisión y recarga: así deja de correr lo ya descargado y se vuelve a preguntar. */
export function resetConsent() {
  removeStorage(CONSENT_KEY)
  window.location.reload()
}

/**
 * Consentimiento de analítica. Sin proveedor configurado no hace nada. La analítica solo se
 * descarga si la persona aceptó, y nunca empieza en las áreas privadas.
 */
export function useAnalyticsConsent(given: () => AnalyticsConfig | null | undefined = () => undefined) {
  // `undefined` = la configuración del sitio; `null` = sin proveedor.
  const config = () => {
    const value = given()
    return value === undefined ? ANALYTICS : value
  }
  const { pathname } = useLocation()
  const consent = signal<Consent>(readConsent())

  effect(() => {
    const current = config()
    if (IS_BROWSER && current && consent() === 'si' && !PRIVATE_PATHS.includes(normalize(pathname()))) loadAnalytics(current)
  })

  const decide = (value: 'si' | 'no') => {
    consent.set(value)
    writeStorage(CONSENT_KEY, value) // sin almacenamiento, la decisión vale solo para esta visita
  }

  return {
    asking: () => Boolean(config()) && consent() === null,
    accept: () => decide('si'),
    reject: () => decide('no'),
  }
}
