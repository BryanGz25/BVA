/**
 * localStorage sin romper la página. En modo privado, con los datos del sitio bloqueados o en
 * algunas pruebas, el almacenamiento puede no existir o lanzar un error al usarlo: en ese caso
 * la función sigue andando y solo no recuerda nada entre visitas.
 *
 * Solo para comodidades de cada visitante (borradores, preferencias, avisos ya vistos). Lo que
 * debe guardarse de verdad va a la API.
 */

/** El valor guardado, o null si no hay o no se puede leer. */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Guarda el valor; devuelve false si no se pudo (no es un error para quien llama). */
export function writeStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/** Borra el valor, si se puede. */
export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Sin almacenamiento no había nada guardado.
  }
}
