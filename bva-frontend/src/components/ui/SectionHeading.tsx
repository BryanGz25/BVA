import type { ElementType } from 'react'

type SectionHeadingProps = {
  as?: ElementType
  /** Va en el título para aria-labelledby. */
  id?: string
  eyebrow?: string
  title: string
  lead?: string
  /** Para secciones con fondo oscuro. */
  onDark?: boolean
  size?: 'xl' | 'lg'
  className?: string
}

/**
 * Título de sección consistente: eyebrow opcional, título (h2 por defecto) y descripción.
 * `onDark` para secciones con fondo oscuro. `id` va en el título para aria-labelledby.
 */
export default function SectionHeading({
  as: Tag = 'h2',
  id,
  eyebrow,
  title,
  lead,
  onDark = false,
  size = 'xl',
  className = '',
}: SectionHeadingProps) {
  return (
    <div className={`flex flex-col gap-4 ${className}`.trim()}>
      {eyebrow && (
        <p
          className={`text-[0.8rem] font-bold tracking-[0.18em] uppercase ${onDark ? 'text-blue-soft' : 'text-blue-strong'}`}
        >
          {eyebrow}
        </p>
      )}
      <Tag id={id} className={size === 'lg' ? 'text-title-lg' : 'text-title-xl'}>
        {title}
      </Tag>
      {lead && (
        <p
          className={`max-w-[34rem] text-[1.0625rem] ${onDark ? 'text-muted-on-dark' : 'text-muted'}`}
        >
          {lead}
        </p>
      )}
    </div>
  )
}
