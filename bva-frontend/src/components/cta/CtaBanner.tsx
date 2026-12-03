import Button from '../ui/Button'
import BookingButton from '../contact/BookingButton'
import CtaTaskBoard from './CtaTaskBoard'
import { useInView } from '../../hooks/useInView'
import { PATHS } from '../../routing/paths'
import { cta } from '../../content/es'

/**
 * Banda de cierre: una tarjeta oscura sobre fondo claro con el llamado a la acción y, al lado,
 * tareas que pasan de «A mano» a automáticas cuando la tarjeta entra en pantalla.
 */
export default function CtaBanner() {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: '0px 0px -20% 0px', once: true })
  return (
    <section className="bg-white py-24 max-[860px]:py-16" aria-labelledby="cta-title">
      <div className="page-container">
        <div
          ref={ref}
          className="relative isolate grid grid-cols-[1.1fr_1fr] items-center gap-12 overflow-hidden rounded-lg bg-ink px-14 py-14 text-white max-[960px]:grid-cols-1 max-[960px]:gap-10 max-[960px]:px-8 max-[560px]:px-5 max-[560px]:py-10"
        >
          {/* Cuadrícula tenue y un brillo azul de marca: el mismo lenguaje del panel. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-1 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_70%_50%,black,transparent_75%)] bg-size-[32px_32px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-32 -z-1 size-105 rounded-full bg-blue/25 blur-[110px]"
          />

          <div className="flex flex-col items-start gap-6">
            <h2 id="cta-title" className="text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
              {cta.title}
            </h2>
            <p className="max-w-120 text-[1.0625rem] text-muted-on-dark">{cta.lead}</p>
            <div className="flex flex-wrap gap-3">
              <Button to={PATHS.contact}>{cta.button} →</Button>
              <BookingButton onDark />
            </div>
          </div>

          <CtaTaskBoard done={inView} />
        </div>
      </div>
    </section>
  )
}
