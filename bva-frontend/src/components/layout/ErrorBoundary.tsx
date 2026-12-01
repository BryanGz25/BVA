import { Component, type ErrorInfo, type ReactNode } from 'react'
import { PATHS } from '../../routing/paths'
import { errorScreen as text } from '../../content/es'

type ErrorBoundaryProps = {
  /** La ruta actual: al cambiar de página el error se reinicia. */
  resetKey?: string
  /** Pieza auxiliar: si falla, no se muestra y el resto del sitio sigue. */
  silent?: boolean
  children?: ReactNode
}

type ErrorBoundaryState = { error: Error | null }

const isChunkError = (error: Error) =>
  /dynamically imported module|Failed to fetch|Importing a module script failed|ChunkLoadError/i.test(
    error.message,
  )

const BUTTON = 'inline-flex min-h-12 cursor-pointer items-center rounded-md border px-6 font-semibold no-underline'

/**
 * Atrapa errores de una pantalla para que no quede en blanco. `resetKey` (la ruta actual)
 * lo reinicia al navegar a otra página. Con `silent`, una pieza auxiliar que falla
 * simplemente no se muestra y el resto del sitio sigue.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui] pantalla con error', error, info.componentStack)
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (this.props.silent) return null
    const chunk = isChunkError(error)
    return (
      <div role="alert" className="page-container grid min-h-[60vh] place-items-center bg-white py-24 text-center shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]">
        <div className="flex max-w-[28rem] flex-col items-center gap-4">
          <h1 className="text-[1.75rem]">{chunk ? text.chunkTitle : text.title}</h1>
          <p className="text-[1.0625rem] text-muted">{chunk ? text.chunkText : text.text}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className={`${BUTTON} border-blue bg-blue text-white`}
              onClick={() => (chunk ? window.location.reload() : this.setState({ error: null }))}
            >
              {chunk ? text.reload : text.retry}
            </button>
            {/* Enlace normal (recarga completa): la barrera también envuelve al enrutador. */}
            <a href={PATHS.home} className={`${BUTTON} border-ink bg-transparent text-ink`}>
              {text.home}
            </a>
          </div>
        </div>
      </div>
    )
  }
}
