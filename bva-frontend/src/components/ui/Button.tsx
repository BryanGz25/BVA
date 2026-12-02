import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Variant = 'primary' | 'glow' | 'secondary' | 'ghost'

type ButtonProps = ButtonHTMLAttributes<HTMLElement> & {
  to?: string
  /** Estado de navegación para enlaces internos (nunca va en la URL). */
  state?: unknown
  href?: string
  variant?: Variant
  /** Variante secundaria sobre fondos oscuros. */
  onDark?: boolean
  className?: string
  children?: ReactNode
}

const BASE =
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-6 text-[0.975rem] font-semibold no-underline transition-[background-color,color,border-color,transform] duration-[160ms] ease-brand active:scale-[0.97] disabled:cursor-progress disabled:opacity-70'

const VARIANTS: Record<Variant | 'secondaryOnDark', string> = {
  primary: 'border-transparent bg-accent text-accent-contrast hover:bg-accent-strong',
  // Borde brillante con el acento del cliente, para fondos oscuros.
  glow: 'border-accent bg-[rgba(var(--accent-rgb),0.08)] text-accent-soft shadow-[0_0_0_1px_rgba(var(--accent-rgb),0.25),0_0_24px_rgba(var(--accent-rgb),0.35)] hover:bg-accent hover:text-accent-contrast hover:shadow-[0_0_32px_rgba(var(--accent-rgb),0.55)]',
  // dark: solo dentro de un panel en modo oscuro (data-panel-theme), nunca en el sitio público.
  secondary:
    'border-ink bg-transparent text-ink hover:bg-ink hover:text-white dark:border-fg dark:text-fg dark:hover:bg-fg dark:hover:text-canvas',
  secondaryOnDark:
    'border-muted-on-dark bg-transparent text-white hover:border-white hover:bg-white hover:text-ink',
  ghost: 'border-transparent bg-transparent px-3 text-inherit hover:bg-[rgba(127,127,127,0.12)]',
}

/**
 * Botón accesible con los estilos de marca y área táctil mínima de 48 px.
 * Con `to` se renderiza como enlace interno (React Router); con `href`, como enlace externo;
 * sin ninguno, como <button>. `onDark` ajusta la variante secundaria sobre fondos oscuros.
 */
export default function Button({
  to,
  href,
  variant = 'primary',
  onDark = false,
  className = '',
  children,
  state,
  ...rest
}: ButtonProps) {
  const variantClass = onDark && variant === 'secondary' ? VARIANTS.secondaryOnDark : VARIANTS[variant]
  const classes = [BASE, variantClass, className].join(' ')

  if (to) {
    return (
      <Link to={to} state={state} className={classes} {...rest}>
        {children}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={classes} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}
