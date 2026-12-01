import type { ReactNode } from 'react'
import SectionHeading from '../ui/SectionHeading'

type Props = { id: string; eyebrow: string; title: string; lead: string; children: ReactNode }

/** Disposición común de las páginas de cuenta: título a la izquierda y tarjeta blanca con el formulario. */
export default function AuthShell({ id, eyebrow, title, lead, children }: Props) {
  return (
    <section className="bg-ink pt-[calc(var(--spacing-header)+4rem)] pb-24 text-white" aria-labelledby={id}>
      <div className="page-container flex flex-wrap items-start justify-between gap-12">
        <div className="flex max-w-[560px] flex-col gap-6">
          <SectionHeading as="h1" id={id} eyebrow={eyebrow} title={title} lead={lead} onDark />
        </div>
        <div className="flex w-full max-w-[28rem] flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,2.5rem)] text-ink">{children}</div>
      </div>
    </section>
  )
}
