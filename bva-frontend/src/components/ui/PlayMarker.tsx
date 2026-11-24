type PlayMarkerProps = {
  /** `line` gris, `blue` azul, `white` blanco. */
  tone?: 'blue' | 'line' | 'white'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASS = {
  sm: 'border-y-[5px] border-l-[8px]',
  md: 'border-y-[7px] border-l-[11px]',
  lg: 'border-y-[10px] border-l-[16px]',
} as const

const TONE_CLASS = {
  blue: 'text-blue',
  line: 'text-line',
  white: 'text-white',
} as const

/** Pequeño triángulo de play de marca (decorativo). `tone="line"` gris, `tone="blue"` azul. */
export default function PlayMarker({ tone = 'blue', size = 'md', className = '' }: PlayMarkerProps) {
  return (
    <span
      className={`inline-block h-0 w-0 border-y-transparent border-l-current transition-[transform,color] duration-[160ms] ease-brand ${SIZE_CLASS[size]} ${TONE_CLASS[tone]} ${className}`.trim()}
      aria-hidden="true"
    />
  )
}
