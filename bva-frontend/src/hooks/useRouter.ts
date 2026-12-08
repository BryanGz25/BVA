import { Injectable, computed, inject, signal } from '@angular/core'
import { ActivatedRoute, ActivationStart, NavigationEnd, NavigationStart, Router } from '@angular/router'
import { toSignal } from '@angular/core/rxjs-interop'

/** Ubicación actual del enrutador como signals (equivale a useLocation y useNavigationType). */
@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly router = inject(Router)
  readonly url = signal(this.router.url)
  /** Cómo se llegó: 'imperative' (enlace o código) o 'popstate' (Atrás/Adelante). */
  readonly trigger = signal<'imperative' | 'popstate' | 'hashchange'>('imperative')
  /** Cambia en cada navegación terminada, aunque la dirección sea la misma. */
  readonly key = signal(0)
  readonly state = signal<Record<string, unknown>>({})

  readonly pathname = computed(() => this.url().split(/[?#]/)[0] || '/')
  readonly search = computed(() => {
    const match = /\?([^#]*)/.exec(this.url())
    return match ? `?${match[1]}` : ''
  })
  readonly hash = computed(() => {
    const index = this.url().indexOf('#')
    return index < 0 ? '' : this.url().slice(index)
  })

  constructor() {
    let incoming: Record<string, unknown> = {}
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.trigger.set(event.navigationTrigger ?? 'imperative')
        // El estado de la navegación se conoce desde el inicio: las páginas lo leen al crearse,
        // antes de que la navegación termine.
        incoming = event.restoredState ?? this.router.getCurrentNavigation()?.extras.state ?? {}
      }
      if (event instanceof ActivationStart) this.state.set(incoming)
      if (event instanceof NavigationEnd) {
        this.url.set(event.urlAfterRedirects)
        this.state.set(incoming)
        this.key.update((k) => k + 1)
      }
    })
  }
}

/** { pathname, search, hash, key, state, navigationType } como signals. */
export function useLocation() {
  const location = inject(LocationService)
  return {
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
    key: location.key,
    state: location.state,
    /** 'POP' al usar Atrás/Adelante; 'PUSH' en cualquier otro caso. */
    navigationType: computed(() => (location.trigger() === 'popstate' ? 'POP' : 'PUSH')),
  }
}

type NavigateOptions = { replace?: boolean; state?: Record<string, unknown> }

/** Función para cambiar de página desde código: navigate('/panel', { replace: true }). */
export function useNavigate() {
  const router = inject(Router)
  return (to: string, options: NavigateOptions = {}) =>
    router.navigateByUrl(to, { replaceUrl: options.replace, state: options.state })
}

/** Parámetros de la ruta (por ejemplo, :slug) como signal. */
export function useParams() {
  const route = inject(ActivatedRoute)
  return toSignal(route.params, { initialValue: route.snapshot.params })
}

/** Parámetros de consulta (?a=1) como URLSearchParams, con una función para cambiarlos. */
export function useSearchParams() {
  const location = inject(LocationService)
  const router = inject(Router)
  const params = computed(() => new URLSearchParams(location.search()))
  const set = (next: URLSearchParams | Record<string, string>, options: { replace?: boolean } = {}) => {
    const query = Object.fromEntries(new URLSearchParams(next as Record<string, string>))
    void router.navigate([], { queryParams: query, replaceUrl: options.replace, queryParamsHandling: '' })
  }
  return { params, set }
}
