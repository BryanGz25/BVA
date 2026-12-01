import { clientSite, type SiteExtras } from '../../content/es'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

type RoomsProps = { style: SiteStyle; demo: SiteDemo; extras: SiteExtras }

/** Módulo de turismo: habitaciones o cabinas con precio por noche y reserva. */
export function SiteRooms({ style, demo, extras }: RoomsProps) {
  const text = clientSite.rooms
  return (
    <div className={`flex flex-col gap-6 bg-white ${style.section}`}>
      <div className="flex flex-col gap-2">
        <p className={style.title}>{text.title}</p>
        <p className="text-[0.9rem] text-muted">{text.lead}</p>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-3">
        {extras.rooms.map((r, i) => {
          const booked = demo.rooms.includes(r.name)
          return (
            <li key={r.name} className={`flex flex-col overflow-hidden ${style.card}`}>
              <span
                aria-hidden="true"
                className="block aspect-[16/10] bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b_140%)] opacity-90"
                style={{ filter: `hue-rotate(${i * 18}deg)` }}
              />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="font-semibold text-ink">{r.name}</p>
                <p className="text-[0.8rem] text-muted">{r.detail}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <span className="text-[0.9rem] font-bold text-ink">
                    {r.price}{' '}
                    <span className="text-[0.75rem] font-normal text-muted">{text.perNight}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => demo.bookRoom(r.name)}
                    className={`min-h-8 cursor-pointer px-3 text-[0.75rem] font-semibold ${booked ? 'text-success' : style.button}`}
                  >
                    {booked ? text.booked : text.book}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
