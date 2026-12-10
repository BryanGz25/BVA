// Datos públicos del sitio. Se configuran con VITE_* en .env (son públicos, no secretos).
// Sin valor, lo que depende de ellos no se muestra (p. ej. sin WhatsApp no hay botón de WhatsApp).
// `?? {}`: el plugin de build (vite.config.ts) importa estos archivos fuera de Vite, sin import.meta.env.
const env: Partial<Record<string, string>> = import.meta.env ?? {}

/** Lee una variable pública sin espacios; vacía = no configurada. */
const read = (name: string): string => (env[name] ?? '').trim()

/** Solo en desarrollo: número de relleno (el build de producción lo rechaza, ver build/envCheck.ts). */
const DEV_WHATSAPP = '50688888888'
const isDev = Boolean((import.meta.env as { DEV?: boolean } | undefined)?.DEV)

export const SITE = Object.freeze({
  name: 'BVA Business Solutions',
  shortName: 'BVA',
  tagline: 'Su negocio, en automático.',
  country: 'Costa Rica',
  email: read('VITE_CONTACT_EMAIL') || 'bvabusinessolutions@gmail.com',
  /**
   * Solo dígitos, con código de país. Vacío = no se muestran enlaces ni el botón de WhatsApp.
   * En desarrollo (npm run dev) sin la variable se usa un número de relleno, para que quien jale la
   * rama vea los botones sin configurar nada. En producción no hay relleno: hace falta el número real.
   */
  whatsapp: (read('VITE_CONTACT_WHATSAPP') || (isDev ? DEV_WHATSAPP : '')).replace(/\D/g, ''),
  url: read('VITE_SITE_URL').replace(/\/+$/, ''),
  /** Página de Facebook de BVA (se puede cambiar con VITE_FACEBOOK_URL). */
  facebook: /^https:\/\//.test(read('VITE_FACEBOOK_URL')) ? read('VITE_FACEBOOK_URL') : 'https://www.facebook.com/profile.php?id=61597379402927',
  /** Enlace para agendar una llamada (Calendly, Cal.com, Google Calendar…). Vacío = sin botón. */
  bookingUrl: /^https:\/\//.test(read('VITE_BOOKING_URL')) ? read('VITE_BOOKING_URL') : '',
})

/** Plazo en que BVA responde una solicitud de cualquier servicio (página, plan, idea o agentes). */
export const RESPONSE_TIME = '24 a 48 horas'

/** Hay un WhatsApp real configurado: solo entonces se muestran sus enlaces. */
export const hasWhatsapp = SITE.whatsapp.length >= 8

/** Número de WhatsApp con formato legible: +506 8888 8888 */
export const whatsappLabel = (digits: string = SITE.whatsapp) =>
  digits.replace(/^(\d{3})(\d{4})(\d{4})$/, '+$1 $2 $3')

/** Enlace directo a WhatsApp con un mensaje inicial. Úselo solo si `hasWhatsapp`. */
export const whatsappUrl = (text = 'Hola BVA, quiero automatizar una tarea de mi negocio.') =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`

/**
 * Analítica opcional. Solo se carga si hay proveedor configurado Y la persona la acepta en el
 * aviso de cookies. Sin proveedor, el sitio no muestra el aviso de consentimiento.
 * - plausible: VITE_ANALYTICS_ID = dominio del sitio en Plausible (p. ej. bva.cr)
 * - ga4: VITE_ANALYTICS_ID = ID de medición (G-XXXXXXX)
 */
export type AnalyticsProvider = 'plausible' | 'ga4'

const provider = read('VITE_ANALYTICS_PROVIDER').toLowerCase()
const analyticsId = read('VITE_ANALYTICS_ID')

export const ANALYTICS: Readonly<{ provider: AnalyticsProvider; id: string } | null> =
  (provider === 'plausible' || provider === 'ga4') && analyticsId
    ? Object.freeze({ provider, id: analyticsId })
    : null

/**
 * Video de la portada controlado por scroll. Sin URL, la portada usa el logo en 3D.
 * Ejemplo: VITE_HERO_VIDEO_URL=/video/hero.mp4 (archivo en public/video/).
 */
export const HERO_VIDEO = Object.freeze({
  src: read('VITE_HERO_VIDEO_URL') || null,
  poster: read('VITE_HERO_VIDEO_POSTER') || undefined,
})
