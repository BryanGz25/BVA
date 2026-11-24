import { PATHS } from '../routing/paths'

/** Navegación principal (misma en escritorio y móvil). */
export const MAIN_LINKS = Object.freeze([
  { to: PATHS.home, label: 'Inicio' },
  { to: PATHS.services, label: 'Servicios' },
])

/** Enlaces del pie de página. */
export const FOOTER_LINKS = Object.freeze([
  { to: PATHS.home, label: 'Inicio' },
  { to: PATHS.services, label: 'Servicios' },
  { to: PATHS.platform, label: 'Plataforma' },
  { to: PATHS.contact, label: 'Contacto' },
  { to: PATHS.privacy, label: 'Política de privacidad' },
])
