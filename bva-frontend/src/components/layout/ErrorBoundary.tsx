import { Component, type ErrorInfo, type ReactNode } from 'react'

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
          <h1 className="text-[1.75rem]">
            {chunk ? 'Hay una versión nueva del sitio' : 'Esta pantalla tuvo un problema'}
          </h1>
          <p className="text-[1.0625rem] text-muted">
            {chunk
              ? 'Recargue la página para descargarla.'
              : 'Intente de nuevo; si sigue pasando, escríbanos y lo revisamos.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-12 cursor-pointer items-center rounded-md border border-blue bg-blue px-6 font-semibold text-white no-underline"
              onClick={() => (chunk ? window.location.reload() : this.setState({ error: null }))}
            >
              {chunk ? 'Recargar' : 'Intentar de nuevo'}
            </button>
            <a
              href="/"
              className="inline-flex min-h-12 cursor-pointer items-center rounded-md border border-ink bg-transparent px-6 font-semibold text-ink no-underline"
            >
              Ir al inicio
            </a>
          </div>
        </div>
      </div>
    )
  }
}
