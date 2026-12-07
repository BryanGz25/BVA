import { ANALYTICS, SITE, type AnalyticsProvider } from './site'

// `?? {}`: el plugin de build importa este archivo fuera de Vite, sin import.meta.env.
const env: Partial<Record<string, string>> = import.meta.env ?? {}

/**
 * DATOS LEGALES DE LA EMPRESA: se configuran con estas variables públicas (no son secretas) en
 * el .env del frontend. Mientras falte alguna se muestra el texto entre corchetes y el build de
 * producción falla (ver build/envCheck.ts), para que nunca se publique un documento a medias.
 */
export const LEGAL_ENV = Object.freeze({
  company: { name: 'VITE_LEGAL_COMPANY', placeholder: '[RAZÓN SOCIAL]' },
  idNumber: { name: 'VITE_LEGAL_ID', placeholder: '[CÉDULA JURÍDICA]' },
  address: { name: 'VITE_LEGAL_ADDRESS', placeholder: '[DIRECCIÓN], Costa Rica' },
  hosting: { name: 'VITE_LEGAL_HOSTING', placeholder: '[PROVEEDOR DE HOSTING Y PAÍS, p. ej. DigitalOcean, Estados Unidos]' },
})

const legalValue = (key: keyof typeof LEGAL_ENV) =>
  (env[LEGAL_ENV[key].name] ?? '').trim() || LEGAL_ENV[key].placeholder

/** Un dato legal sigue sin llenar (entre corchetes). */
export const isPlaceholder = (value: string) => /\[[^\]]*\]/.test(value)

/**
 * Datos legales de BVA y versiones de los documentos. Es el único lugar donde se leen:
 * los textos de /terminos, /privacidad y /cookies los toman de aquí.
 *
 * ANTES DE PUBLICAR: configurar las variables VITE_LEGAL_* y pedir a un abogado que revise los
 * tres documentos. Al cambiar el contenido de un documento, cambie su versión: la versión aceptada
 * viaja con cada solicitud y queda en la bitácora como prueba.
 */
export const LEGAL = Object.freeze({
  /** Nombre comercial. */
  brand: SITE.name,
  /** Razón social inscrita (persona jurídica) o nombre de la persona física titular. */
  company: legalValue('company'),
  /** Cédula jurídica o física. */
  idNumber: legalValue('idNumber'),
  address: legalValue('address'),
  /** Correo para derechos de datos personales y reclamos. */
  privacyEmail: SITE.email,
  /** Fecha en que entran a regir los documentos (texto visible). */
  updatedAt: '30 de noviembre de 2026',
  /**
   * Versiones de los textos fijos. Rigen mientras BVA no publique otra desde /admin (ver
   * services/legalService.ts). Si cambian aquí, cambie también STATIC_LEGAL_VERSIONS del backend.
   */
  privacyVersion: '2026-11-30',
  termsVersion: '2026-11-30',
  /** Dónde se alojan los datos (servidor de la API y base de datos). */
  hosting: legalValue('hosting'),
  /** Cuánto tiempo se guarda una solicitud que no terminó en contrato. */
  requestRetention: '12 meses',
  /** Cuánto se conservan los datos de un cliente después de terminar el servicio. */
  exportWindowDays: 30,
})

/** Qué guarda el sitio en el navegador. Se muestra en la política de cookies. */
export type StorageItem = {
  name: string
  kind: 'Cookie' | 'Almacenamiento local' | 'Almacenamiento de sesión'
  purpose: string
  duration: string
  /** Quién la pone: BVA (propia) o un tercero. */
  owner: string
}

const BASE_STORAGE_ITEMS: readonly StorageItem[] = [
  {
    name: '__Host-bva_session',
    kind: 'Cookie',
    purpose:
      'Mantiene abierta la sesión de quien ingresa al panel (clientes y administradores). Es HttpOnly: el código de la página no puede leerla.',
    duration: 'Se borra tras 5 minutos sin actividad y, como máximo, a las 8 horas',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:pagina-blanca:v1',
    kind: 'Almacenamiento local',
    purpose: 'Recuerda su avance al armar la vista previa de la página blanca.',
    duration: 'Hasta que pulse «Empezar de nuevo» o borre los datos del navegador',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:pagina-modular:v2',
    kind: 'Almacenamiento local',
    purpose: 'Recuerda el plan modular que está armando.',
    duration: 'Hasta que pulse «Empezar de nuevo» o borre los datos del navegador',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:idea-a-medida:v1',
    kind: 'Almacenamiento local',
    purpose: 'Recuerda las respuestas del asistente «Construyamos su idea» hasta que la envíe.',
    duration: 'Hasta que pulse «Empezar de nuevo» o borre los datos del navegador',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:tip:* · bva:tour:* · bva:aviso-cookies',
    kind: 'Almacenamiento local',
    purpose: 'Recuerda que ya cerró un aviso o que ya vio el recorrido guiado, para no mostrarlo otra vez.',
    duration: 'Hasta que borre los datos del navegador',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:primera-vez',
    kind: 'Almacenamiento local',
    purpose: 'Recuerda que ya vio la invitación «¿Primera vez aquí?», para mostrarla una sola vez en todo el sitio.',
    duration: 'Hasta que borre los datos del navegador',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva:sesion · bva:actividad',
    kind: 'Almacenamiento local',
    purpose:
      'Indica que hay una sesión abierta (para mostrar «Ir al panel») y coordina la última actividad entre pestañas para el cierre por inactividad. No guarda el token ni datos personales.',
    duration: 'Se borra al cerrar sesión o cuando la sesión caduca',
    owner: 'BVA (propia)',
  },
  {
    name: 'bva-chunk-reload',
    kind: 'Almacenamiento de sesión',
    purpose: 'Evita recargar la página dos veces seguidas si falla la descarga de una sección.',
    duration: 'Hasta cerrar la pestaña',
    owner: 'BVA (propia)',
  },
]

/** Solo si el sitio tiene analítica configurada: la decisión y las cookies del proveedor. */
const ANALYTICS_STORAGE_ITEMS: Readonly<Record<AnalyticsProvider, readonly StorageItem[]>> = {
  plausible: [],
  ga4: [
    {
      name: '_ga · _ga_*',
      kind: 'Cookie',
      purpose: 'Google Analytics: cuenta visitas de forma agregada. Solo se pone si usted acepta la analítica.',
      duration: 'Hasta 2 años',
      owner: 'Google (tercero)',
    },
  ],
}

const CONSENT_ITEM: StorageItem = {
  name: 'bva:analitica',
  kind: 'Almacenamiento local',
  purpose: 'Guarda si aceptó o rechazó la analítica, para no volver a preguntarle.',
  duration: 'Hasta que borre los datos del navegador',
  owner: 'BVA (propia)',
}

export const STORAGE_ITEMS: readonly StorageItem[] = Object.freeze(
  ANALYTICS
    ? [...BASE_STORAGE_ITEMS, CONSENT_ITEM, ...ANALYTICS_STORAGE_ITEMS[ANALYTICS.provider]]
    : [...BASE_STORAGE_ITEMS],
)
