/**
 * true en el navegador; false al prerenderizar en el servidor (allí no existen window ni document).
 * Lo que solo tiene sentido con una pantalla (scroll, observadores, eventos, almacenamiento) se corta
 * con esto. Lo que debe quedar en el HTML (título, meta, JSON-LD) usa el DOCUMENT de Angular.
 */
export const IS_BROWSER = typeof window !== 'undefined' && typeof document !== 'undefined'
