import { IS_BROWSER } from '../utils/browser'

const RELOAD_KEY = 'bva-chunk-reload'

/**
 * Carga diferida resistente: si el archivo de una página no descarga (se publicó una versión nueva y el
 * nombre cambió, la red falló o una extensión lo bloqueó), reintenta una vez y, si sigue fallando,
 * recarga la página UNA sola vez para traer la versión vigente. Así nunca queda la pantalla en blanco.
 */
export async function loadWithRetry<T>(importer: () => Promise<T>): Promise<T> {
  try {
    const mod = await importer()
    try {
      sessionStorage.removeItem(RELOAD_KEY)
    } catch {
      // Al prerenderizar (o sin almacenamiento) no hay nada que limpiar.
    }
    return mod
  } catch (firstError) {
    try {
      await new Promise((resolve) => setTimeout(resolve, 600))
      return await importer()
    } catch {
      let alreadyReloaded = false
      try {
        alreadyReloaded = sessionStorage.getItem(RELOAD_KEY) === '1'
        if (!alreadyReloaded) sessionStorage.setItem(RELOAD_KEY, '1')
      } catch {
        alreadyReloaded = true // sin almacenamiento no se puede evitar un bucle: no recargar
      }
      if (!alreadyReloaded && IS_BROWSER) window.location.reload()
      throw firstError // lo muestra la pantalla de error si la recarga no ocurre
    }
  }
}
