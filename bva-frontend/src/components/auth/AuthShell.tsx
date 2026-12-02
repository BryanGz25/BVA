import type { ReactNode } from 'react'
import SectionHeading from '../ui/SectionHeading'
import AuthBackdrop from './AuthBackdrop'
import AuthTabs, { type AuthTab } from './AuthTabs'

type Props = {
  id: string
  eyebrow: string
  title: string
  lead: string
  children: ReactNode
  /** Tarjeta en vivo bajo el título (ingreso y registro). En celular queda compacta, sobre el formulario. */
  preview?: ReactNode
  /** Aviso bajo el título (por ejemplo, «su sesión se cerró»). */
  notice?: ReactNode
  /** Muestra las pestañas «Ingresar / Crear cuenta» arriba del formulario. */
  tab?: AuthTab
}

/** Disposición común de las páginas de cuenta: fondo con aurora, título y tarjeta en vivo, y el formulario. */
export default function AuthShell({ id, eyebrow, title, lead, children, preview, notice, tab }: Props) {
  return (
    <section
      className="relative isolate min-h-svh overflow-hidden bg-ink pt-[calc(var(--spacing-header)+3.5rem)] pb-20 text-white max-[960px]:pt-[calc(var(--spacing-header)+2rem)]"
      aria-labelledby={id}
    >
      <AuthBackdrop />
      <div className="page-container grid grid-cols-[minmax(0,1fr)_minmax(0,28rem)] items-start gap-x-16 gap-y-8 max-[960px]:grid-cols-1">
        <div className="flex max-w-[34rem] flex-col gap-8 max-[960px]:gap-5">
          <SectionHeading as="h1" id={id} eyebrow={eyebrow} title={title} lead={lead} onDark />
          {notice}
          {preview}
        </div>
        <div className="flex flex-col gap-6 rounded-[28px] bg-white p-[clamp(1.5rem,4vw,2.5rem)] text-ink shadow-[0_40px_120px_-50px_rgba(0,0,0,0.9)] animate-rise">
          {tab && <AuthTabs active={tab} />}
          {children}
        </div>
      </div>
    </section>
  )
}
