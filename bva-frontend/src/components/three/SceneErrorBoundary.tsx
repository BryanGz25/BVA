import { Component, type ReactNode } from 'react'

type SceneErrorBoundaryProps = { fallback: ReactNode; children?: ReactNode }
type SceneErrorBoundaryState = { failed: boolean }

/** Si el navegador no soporta WebGL, muestra el contenido de respaldo en vez de romper la página. */
export default class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    if (import.meta.env.DEV) console.warn('[3D] Escena desactivada:', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
