import { Injectable, inject, signal } from '@angular/core'
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router'

/**
 * Estado de la navegación. Equivale al Suspense de React: mientras se descarga la primera página
 * (carga diferida) se muestra el esqueleto de carga; luego las páginas se cambian sin parpadeo.
 */
@Injectable({ providedIn: 'root' })
export class NavigationState {
  /** true mientras el enrutador resuelve una navegación. */
  readonly loading = signal(false)
  /** true cuando ya se mostró alguna página (después, el esqueleto no reemplaza a la anterior). */
  readonly rendered = signal(false)

  constructor() {
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationStart) this.loading.set(true)
      else if (event instanceof NavigationEnd) {
        this.loading.set(false)
        this.rendered.set(true)
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) this.loading.set(false)
    })
  }
}
