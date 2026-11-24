import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { useInView } from '../../hooks/useInView'
import { useReducedMotion } from '../../context/MotionContext'
import SceneErrorBoundary from './SceneErrorBoundary'

/** Props que toda escena recibe: si debe animarse y si la persona pidió movimiento reducido. */
export type SceneBaseProps = { active: boolean; reduced: boolean }

type LazyLoader<P extends SceneBaseProps> = () => Promise<{ default: ComponentType<P> }>

type LazySceneProps<P extends SceneBaseProps> = {
  loader: LazyLoader<P>
  label: string
  className?: string
  fallback?: ReactNode
  sceneProps?: Omit<P, keyof SceneBaseProps>
}

/**
 * Carga una escena 3D solo cuando su sección se acerca a la pantalla.
 * La escena recibe `active` (animar o no) y `reduced` (movimiento reducido).
 * Three.js no entra en el paquete inicial: llega con `loader`.
 */
export default function LazyScene<P extends SceneBaseProps>({
  loader,
  label,
  className,
  fallback = null,
  sceneProps,
}: LazySceneProps<P>) {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: '300px 0px' })
  const reduced = useReducedMotion()
  const [Scene, setScene] = useState<ComponentType<P> | null>(null)

  useEffect(() => {
    if (!inView || Scene) return undefined
    let alive = true
    loader()
      .then((module) => {
        if (alive) setScene(() => module.default)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [inView, Scene, loader])

  // Las props de cada escena las completa este componente; sceneProps son las propias de la escena.
  const props = { active: inView && !reduced, reduced, ...sceneProps } as P

  return (
    <div ref={ref} className={className} role="img" aria-label={label}>
      {Scene ? (
        <SceneErrorBoundary fallback={fallback}>
          <Scene {...props} />
        </SceneErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  )
}
