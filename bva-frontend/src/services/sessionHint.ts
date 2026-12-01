/**
 * Marca de qué panel tiene la sesión abierta en esta pestaña ("admin" o "client"), para que el
 * encabezado muestre "Mi panel" en vez de "Iniciar sesión" sin preguntar al servidor en cada página.
 *
 * No es un dato de seguridad: la sesión real vive en una cookie HttpOnly. Si la marca quedó vieja,
 * el panel recibe 401, la borra y lleva a /ingresar.
 */
export type PanelKind = 'admin' | 'client'

const KEY = 'bva-panel'
const EVENT = 'bva-panel-change'

export function readPanel(): PanelKind | null {
  try {
    const value = sessionStorage.getItem(KEY)
    return value === 'admin' || value === 'client' ? value : null
  } catch {
    return null
  }
}

/** Guarda (o borra con null) el panel abierto y avisa a quien escucha. */
export function savePanel(kind: PanelKind | null): void {
  try {
    if (kind) sessionStorage.setItem(KEY, kind)
    else sessionStorage.removeItem(KEY)
  } catch {
    // Sin almacenamiento disponible: el encabezado simplemente muestra "Iniciar sesión".
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Escucha cambios de la marca (en esta pestaña y en otras). Devuelve la función para dejar de escuchar. */
export function onPanelChange(callback: () => void): () => void {
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
