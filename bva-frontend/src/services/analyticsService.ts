import type { AnalyticsProvider } from '../config/site'

export type AnalyticsConfig = { provider: AnalyticsProvider; id: string }

type AnalyticsWindow = Window & { dataLayer?: unknown[] }

const SCRIPT_ID = 'bva-analitica'

const scriptUrl = ({ provider, id }: AnalyticsConfig) =>
  provider === 'plausible'
    ? 'https://plausible.io/js/script.js'
    : `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`

/** Prepara la cola de Google Analytics sin código en línea (la CSP no lo permite). */
function queueGa4(id: string) {
  const target = window as AnalyticsWindow
  const queue = (target.dataLayer ??= [])
  // gtag.js espera el objeto `arguments`, no un arreglo.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments)
  }
  gtag('js', new Date())
  gtag('config', id)
}

/** Descarga la analítica configurada, una sola vez. Llamar solo con el consentimiento dado. */
export function loadAnalytics(config: AnalyticsConfig) {
  if (document.getElementById(SCRIPT_ID)) return
  if (config.provider === 'ga4') queueGa4(config.id)
  const script = document.createElement('script')
  script.id = SCRIPT_ID
  script.async = true
  script.src = scriptUrl(config)
  if (config.provider === 'plausible') script.dataset.domain = config.id
  document.head.appendChild(script)
}
