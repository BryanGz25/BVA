import { clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

type BookingProps = { style: SiteStyle; demo: SiteDemo; draft: Draft }

const CHIP =
  'min-h-9 cursor-pointer rounded-full border px-3 text-[0.8rem] font-semibold transition-colors'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'border-(--pv-accent) bg-(--pv-accent) text-(--pv-on-accent)' : 'border-line bg-white text-ink hover:border-ink'}`

/** Módulo de citas: elegir servicio, día y hora, y reservar. */
export function SiteBooking({ style, demo, draft }: BookingProps) {
  const { booking: b } = demo
  const text = clientSite.booking
  const services = draft.items.map((i) => i.name).filter(Boolean)
  const groups: [string, readonly string[], 'service' | 'day' | 'time'][] = [
    [text.service, services, 'service'],
    [text.day, text.days, 'day'],
    [text.time, text.times, 'time'],
  ]
  return (
    <div className={`flex flex-col gap-5 ${style.alt} ${style.section}`}>
      <div className="flex flex-col gap-2">
        <p className={style.title}>{text.title}</p>
        <p className="text-[0.9rem] text-muted">{text.lead}</p>
      </div>
      <div className={`flex flex-col gap-4 bg-white p-5 ${style.card}`}>
        {groups.map(([label, options, key]) => (
          <div key={key} role="group" aria-label={label} className="flex flex-col gap-2">
            <span className="text-[0.75rem] font-bold tracking-[0.1em] text-muted uppercase">
              {label}
            </span>
            <div className="flex flex-wrap gap-2">
              {options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={b[key] === i}
                  onClick={() => demo.pick(key, i)}
                  className={chip(b[key] === i)}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        ))}
        {b.done ? (
          <p
            role="status"
            className="rounded-md bg-[rgba(15,118,110,0.08)] p-3 text-[0.9rem] font-semibold text-success animate-[rise_320ms_var(--ease-brand)_both]"
          >
            {text.done(services[b.service] ?? '', text.days[b.day], text.times[b.time])}
          </p>
        ) : (
          <button
            type="button"
            onClick={demo.confirmBooking}
            className={`min-h-11 cursor-pointer self-start px-5 text-[0.9rem] font-semibold ${style.button}`}
          >
            {text.confirm}
          </button>
        )}
      </div>
    </div>
  )
}
