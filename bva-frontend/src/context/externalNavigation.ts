import { InjectionToken } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

/**
 * Salida a otra dirección fuera del enrutador (por ejemplo, la API que redirige a Google). Es un token
 * para que las pruebas lo cambien por un espía sin tocar la ubicación real del navegador.
 */
export const EXTERNAL_NAVIGATION = new InjectionToken<(url: string) => void>('bva.navegacion-externa', {
  providedIn: 'root',
  factory: () => (url) => {
    if (IS_BROWSER) window.location.assign(url)
  },
})
