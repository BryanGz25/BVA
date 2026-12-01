import { clientSite, type SiteExtras } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

type ModuleProps = { style: SiteStyle; demo: SiteDemo }

const CHIP =
  'min-h-9 cursor-pointer rounded-full border px-3 text-[0.8rem] font-semibold transition-colors'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'border-(--pv-accent) bg-(--pv-accent) text-(--pv-on-accent)' : 'border-line bg-white text-ink hover:border-ink'}`

/** Módulo de citas: elegir servicio, día y hora, y reservar. */
export function SiteBooking({ style, demo, draft }: ModuleProps & { draft: Draft }) {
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

/** Módulo de turismo: habitaciones o cabinas con precio por noche y reserva. */
export function SiteRooms({ style, demo, extras }: ModuleProps & { extras: SiteExtras }) {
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

/** Módulo CRM: formulario para que el visitante deje sus datos (queda como cliente potencial). */
export function SiteLead({ style, demo, businessName }: ModuleProps & { businessName: string }) {
  const text = clientSite.lead
  return (
    <div className={`grid items-center gap-5 bg-ink text-white @2xl:grid-cols-2 ${style.section}`}>
      <div className="flex flex-col gap-2">
        <p className="font-(family-name:--pv-font) text-[1.6rem] font-bold">{text.title}</p>
        <p className="text-[0.9rem] text-[rgba(255,255,255,0.75)]">{text.text}</p>
      </div>
      {demo.leadSent ? (
        <p
          role="status"
          className="rounded-md bg-[rgba(255,255,255,0.08)] p-4 font-semibold animate-[rise_320ms_var(--ease-brand)_both]"
        >
          {text.sent}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            demo.sendLead()
          }}
          className="flex flex-col gap-2.5"
        >
          <input
            aria-label={text.name}
            placeholder={text.name}
            className="min-h-11 rounded-md border border-line-dark bg-ink-soft px-3 text-white placeholder:text-muted-on-dark"
          />
          <input
            aria-label={text.phone}
            placeholder={text.phone}
            inputMode="tel"
            className="min-h-11 rounded-md border border-line-dark bg-ink-soft px-3 text-white placeholder:text-muted-on-dark"
          />
          <label className="flex items-start gap-2.5 text-[0.8rem] leading-snug text-[rgba(255,255,255,0.8)]">
            <input
              type="checkbox"
              checked={demo.leadConsent}
              onChange={demo.toggleLeadConsent}
              aria-invalid={demo.leadError}
              className="mt-0.5 size-4 shrink-0 accent-(--pv-accent)"
            />
            <span>
              {text.consent(businessName)}{' '}
              <button type="button" onClick={() => demo.openLegal('privacidad')} className="cursor-pointer text-white underline underline-offset-2">
                {text.privacyLink}
              </button>
            </span>
          </label>
          {demo.leadError && (
            <p role="alert" className="text-[0.8rem] font-semibold text-[#fca5a5]">
              {text.consentError}
            </p>
          )}
          <button
            type="submit"
            className={`min-h-11 cursor-pointer px-5 font-semibold ${style.buttonOnDark}`}
          >
            {text.send}
          </button>
        </form>
      )}
    </div>
  )
}
