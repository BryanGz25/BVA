import PanelSegment from './PanelSegment'
import { greetName, passInitials, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const { pass: text } = login

/** Alturas fijas de las barras del gráfico de ejemplo y su entrada escalonada. */
const BARS = ['h-[42%]', 'h-[64%]', 'h-[50%]', 'h-[78%]', 'h-[60%]', 'h-[92%]', 'h-[70%]'] as const
const BAR_DELAYS = [
  '[animation-delay:0ms]',
  '[animation-delay:70ms]',
  '[animation-delay:140ms]',
  '[animation-delay:210ms]',
  '[animation-delay:280ms]',
  '[animation-delay:350ms]',
  '[animation-delay:420ms]',
] as const

type PanelMainProps = { view: PassView; lit: number }

/** Contenido del panel en miniatura: saludo (2.ª parte), cifras y gráfico de la semana (3.ª parte). */
export default function PanelMain({ view, lit }: PanelMainProps) {
  const name = greetName(view.person, text.person)
  const charts = lit >= 3
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <PanelSegment on={lit >= 2} className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <p key={name} className="truncate font-display text-[1.05rem] font-bold animate-[fade-in_240ms_ease-out_both]">
            {name ? text.panel.greeting(name) : text.panel.greeting('…')}
          </p>
          <p className="text-[0.72rem] text-muted-on-dark">{text.panel.today}</p>
        </div>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-(--pass) bg-(--pass)/20 text-[0.7rem] font-bold">
          {passInitials(name) || '·'}
        </span>
      </PanelSegment>

      <PanelSegment on={charts} className="grid grid-cols-3 gap-2">
        {text.panel.kpis.map((kpi) => (
          <div key={kpi.label} className="flex min-w-0 flex-col gap-0.5 rounded-sm bg-black/30 p-2.5">
            <span className="truncate text-[0.62rem] text-muted-on-dark">{kpi.label}</span>
            <span className="font-display text-[1rem] font-bold">{kpi.value}</span>
          </div>
        ))}
      </PanelSegment>

      <PanelSegment on={charts} className="flex flex-col gap-2 rounded-sm bg-black/30 p-3 max-[560px]:hidden">
        <span className="text-[0.62rem] text-muted-on-dark">{text.panel.chart}</span>
        <div className="flex h-20 items-end gap-1.5 max-[960px]:h-14">
          {BARS.map((height, i) => (
            <span key={i} className="flex h-full flex-1 flex-col justify-end gap-1">
              <span
                className={`block w-full ${height} origin-bottom rounded-t-[3px] bg-[linear-gradient(180deg,var(--pass),rgba(255,255,255,0.08))] ${charts ? `animate-bar-rise motion-reduce:animate-none ${BAR_DELAYS[i]}` : ''}`}
              />
              <span className="text-center text-[0.55rem] text-muted-on-dark">{text.panel.days[i]}</span>
            </span>
          ))}
        </div>
      </PanelSegment>
    </div>
  )
}
