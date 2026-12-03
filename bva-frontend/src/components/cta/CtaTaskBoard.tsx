import { Check } from 'lucide-react'
import { cta } from '../../content/es'

/** Retraso de cada fila: las tareas se automatizan una tras otra. */
const DELAYS = ['delay-200', 'delay-550', 'delay-900', 'delay-1250'] as const

type CtaTaskBoardProps = { done: boolean }

/**
 * Ilustración de la banda de cierre: tareas de todos los días que pasan de «A mano» a automáticas.
 * `done` llega en verdadero al entrar en pantalla; con movimiento reducido se ve directo el final.
 */
export default function CtaTaskBoard({ done }: CtaTaskBoardProps) {
  const { board } = cta
  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col gap-4 rounded-md border border-line-dark bg-ink-soft/80 p-5 shadow-[0_30px_80px_-40px_rgba(47,91,255,0.55)] backdrop-blur-sm"
    >
      <p className="text-[0.72rem] font-semibold tracking-[0.14em] text-blue-soft uppercase">{board.title}</p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {board.tasks.map((task, i) => (
          <li
            key={task.label}
            className="flex items-center gap-3 rounded-sm border border-line-dark bg-ink px-3 py-2.5"
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ease-brand motion-reduce:transition-none ${DELAYS[i]} ${done ? 'border-blue bg-blue text-white' : 'border-line-dark text-transparent'}`}
            >
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <span
                className={`min-w-0 text-[0.92rem] transition-colors duration-300 motion-reduce:transition-none ${DELAYS[i]} ${done ? 'text-muted-on-dark' : 'text-white'}`}
              >
                {task.label}
              </span>
              <span className="grid shrink-0 text-[0.78rem] font-semibold whitespace-nowrap">
                <span
                  className={`col-start-1 row-start-1 rounded-full bg-white/5 px-2.5 py-1 text-muted-on-dark transition-[opacity,transform] duration-300 ease-brand motion-reduce:transition-none ${DELAYS[i]} ${done ? '-translate-y-2 opacity-0' : 'opacity-100'}`}
                >
                  {board.before}
                </span>
                <span
                  className={`col-start-1 row-start-1 rounded-full bg-blue/15 px-2.5 py-1 text-blue-soft transition-[opacity,transform] duration-300 ease-brand motion-reduce:transition-none ${DELAYS[i]} ${done ? 'opacity-100' : 'translate-y-2 opacity-0'}`}
                >
                  {task.after}
                </span>
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <span className="h-1 overflow-hidden rounded-full bg-line-dark">
          <span
            className={`block h-full rounded-full bg-blue transition-[width] duration-1500 ease-brand motion-reduce:transition-none ${done ? 'w-full' : 'w-0'}`}
          />
        </span>
        <p className={`text-[0.8rem] text-muted-on-dark transition-opacity duration-500 delay-1500 motion-reduce:transition-none ${done ? 'opacity-100' : 'opacity-0'}`}>
          {board.done}
        </p>
      </div>
    </div>
  )
}
