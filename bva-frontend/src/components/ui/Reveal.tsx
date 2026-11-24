import type { CSSProperties, ElementType, ReactNode } from 'react'
import { useInView } from '../../hooks/useInView'

type RevealProps = {
  as?: ElementType
  delay?: number
  className?: string
  children?: ReactNode
} & Record<string, unknown>

/** Muestra su contenido con un revelado corto cuando entra en pantalla (solo opacity y transform). */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }: RevealProps) {
  const [ref, inView] = useInView({ rootMargin: '0px 0px -10% 0px', once: true })
  const style: CSSProperties | undefined = delay ? { transitionDelay: `${delay}ms` } : undefined
  const state = inView ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 motion-reduce:translate-y-0'
  return (
    <Tag ref={ref} className={`reveal-transition ${state} ${className}`.trim()} style={style} {...rest}>
      {children}
    </Tag>
  )
}
