import { SITE } from './site'

/**
 * Datos legales de BVA y versiones de los documentos. Es el único lugar donde se llenan:
 * los textos de /terminos, /privacidad y /cookies los leen de aquí.
 *
 * ANTES DE PUBLICAR: reemplazar los valores entre corchetes por los reales y pedir a un abogado
 * que revise los tres documentos. Al cambiar el contenido de un documento, cambie su versión:
 * la versión aceptada viaja con cada solicitud y queda en la bitácora como prueba.
 */
export const LEGAL = Object.freeze({
  /** Nombre comercial. */
  brand: SITE.name,
  /** Razón social inscrita (persona jurídica) o nombre de la persona física titular. */
  company: '[RAZÓN SOCIAL]',
  /** Cédula jurídica o física. */
  idNumber: '[CÉDULA JURÍDICA]',
  address: '[DIRECCIÓN], Costa Rica',
  /** Correo para derechos de datos personales y reclamos. */
  privacyEmail: SITE.email,
  /** Fecha en que entran a regir los documentos (texto visible). */
  updatedAt: '30 de noviembre de 2026',
  /** Versiones aceptadas por las personas (se guardan con cada solicitud). */
  privacyVersion: '2026-11-30',
  termsVersion: '2026-11-30',
  /** Dónde se alojan los datos (servidor de la API y base de datos). */
  hosting: '[PROVEEDOR DE HOSTING Y PAÍS, p. ej. DigitalOcean, Estados Unidos]',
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

export const STORAGE_ITEMS: readonly StorageItem[] = Object.freeze([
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
    name: 'bva-chunk-reload',
    kind: 'Almacenamiento de sesión',
    purpose: 'Evita recargar la página dos veces seguidas si falla la descarga de una sección.',
    duration: 'Hasta cerrar la pestaña',
    owner: 'BVA (propia)',
  },
])
