import { PATHS } from '../routing/paths'

/** Navegación principal (misma en escritorio y móvil). */
export const MAIN_LINKS = Object.freeze([
  { to: PATHS.home, label: 'Inicio' },
  { to: PATHS.services, label: 'Servicios' },
  { to: PATHS.gallery, label: 'Ejemplos' },
  { to: PATHS.agents, label: 'Agentes IA' },
])

/** Enlaces del pie de página, en dos grupos parejos (la marca ya lleva a Inicio). */
export const FOOTER_GROUPS = Object.freeze([
  {
    title: 'Soluciones',
    links: [
      { to: PATHS.services, label: 'Servicios' },
      { to: PATHS.gallery, label: 'Ejemplos' },
      { to: PATHS.customIdea, label: 'Construyamos su idea' },
      { to: PATHS.agents, label: 'Agentes de IA' },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { to: PATHS.platform, label: 'Plataforma' },
      { to: PATHS.contact, label: 'Contacto' },
      { to: PATHS.tracking, label: 'Seguimiento' },
    ],
  },
])

/** Documentos legales: pie de página y pestañas entre documentos. */
export const LEGAL_LINKS = Object.freeze([
  { to: PATHS.terms, label: 'Términos y condiciones' },
  { to: PATHS.privacy, label: 'Política de privacidad' },
  { to: PATHS.cookies, label: 'Política de cookies' },
])
