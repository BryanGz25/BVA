import { LEGAL_ENV, isPlaceholder } from '../src/config/legal'

type Env = Readonly<Record<string, string | undefined>>

/** WhatsApp de relleno que tuvo el sitio en desarrollo: nunca debe llegar a producción. */
const FAKE_WHATSAPP = /^506(8888){2}$/

/**
 * Datos reales que faltan para publicar: WhatsApp, URL del sitio y datos legales.
 * Devuelve una línea por problema (vacío = todo listo).
 */
export function releaseProblems(env: Env): string[] {
  const problems: string[] = []
  const whatsapp = (env.VITE_CONTACT_WHATSAPP ?? '').replace(/\D/g, '')
  if (whatsapp.length < 8) problems.push('VITE_CONTACT_WHATSAPP vacío: el sitio no mostrará WhatsApp.')
  else if (FAKE_WHATSAPP.test(whatsapp)) problems.push('VITE_CONTACT_WHATSAPP tiene el número de relleno 50688888888.')
  if (!/^https?:\/\//.test(env.VITE_SITE_URL ?? '')) {
    problems.push('VITE_SITE_URL vacío: no se generan sitemap.xml ni URLs canónicas absolutas.')
  }
  for (const { name, placeholder } of Object.values(LEGAL_ENV)) {
    const value = (env[name] ?? '').trim()
    if (!value) problems.push(`${name} vacío: los documentos legales mostrarán «${placeholder}».`)
    else if (isPlaceholder(value)) problems.push(`${name} sigue entre corchetes: «${value}».`)
  }
  return problems
}

const isLocal = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url)

/**
 * ¿Este build va a producción de verdad? Entonces los datos que faltan detienen el build.
 * - BVA_STRICT_ENV=1 lo fuerza; BVA_STRICT_ENV=0 lo apaga (solo para pruebas locales).
 * - Sin la variable: es estricto cuando VITE_SITE_URL apunta a un dominio público.
 */
export function isStrictRelease(mode: string, env: Env, processEnv: Env): boolean {
  if (mode !== 'production') return false
  if (processEnv.BVA_STRICT_ENV === '1') return true
  if (processEnv.BVA_STRICT_ENV === '0') return false
  const site = env.VITE_SITE_URL ?? ''
  return /^https:\/\//.test(site) && !isLocal(site)
}
