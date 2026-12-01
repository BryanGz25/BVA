import { blankPreview, clientSite, type SiteExtras } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import { SiteLegalLinks, SiteLegalPanel } from './SiteLegal'

/** Módulo de promociones: franja arriba de la página con la promoción vigente. */
export function SitePromo({ extras }: { extras: SiteExtras }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-(--pv-accent) px-5 py-2.5 text-center text-[0.85rem] text-(--pv-on-accent)">
      <span className="rounded-full bg-[rgba(0,0,0,0.18)] px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.1em] uppercase">
        {clientSite.promo.badge}
      </span>
      <span className="font-semibold">{extras.promo.title}</span>
      <span className="opacity-85">{extras.promo.text}</span>
    </div>
  )
}


/**
 * Pie de la página del cliente: datos del negocio, redes y avisos legales generados con su
 * nombre (privacidad, cookies y, si tiene agente, uso de IA). Sus clientes finales siempre saben
 * quién usa sus datos y cómo pedir que los borren.
 */
export function SiteFooter({ draft, demo, withAi }: { draft: Draft; demo: SiteDemo; withAi: boolean }) {
  const name = draft.name.trim() || '—'
  const digits = draft.whatsapp.replace(/\D/g, '')
  const contact = digits.length === 8 ? `WhatsApp +506 ${digits}` : draft.address
  return (
    <footer className="bg-ink text-[0.8rem] text-muted-on-dark">
      <SiteLegalPanel demo={demo} name={name} contact={contact} />
      <div className="flex flex-col gap-4 px-5 py-8 @2xl:flex-row @2xl:items-end @2xl:justify-between @2xl:px-10">
        <div className="flex flex-col gap-1">
          <p className="font-(family-name:--pv-font) text-[1.05rem] font-bold text-white">{name}</p>
          <p>{draft.hours}</p>
          <p>{draft.address}</p>
        </div>
        <div className="flex flex-col gap-2 @2xl:items-end">
          <ul className="m-0 flex list-none gap-3 p-0">
            {clientSite.social.map((s) => (
              <li key={s} className="rounded-full border border-line-dark px-3 py-1 text-white">
                {s}
              </li>
            ))}
          </ul>
          <SiteLegalLinks demo={demo} withAi={withAi} />
          <p>{blankPreview.site.footer(name)}</p>
        </div>
      </div>
    </footer>
  )
}

/** Módulo de agentes de IA: chat flotante que responde con los datos reales del negocio. */
export function SiteChat({ draft, demo }: { draft: Draft; demo: SiteDemo }) {
  const text = clientSite.chat
  const answers = [
    text.hoursAnswer(draft.hours),
    text.addressAnswer(draft.address),
    text.bookAnswer,
  ]
  return (
    <div className="pointer-events-none sticky bottom-3 z-30 flex flex-col items-end gap-2 px-3">
      {demo.chatOpen && (
        <div
          role="dialog"
          aria-label={text.title(draft.name)}
          className="pointer-events-auto flex w-[min(20rem,100%)] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-xl animate-[rise_320ms_var(--ease-brand)_both]"
        >
          <p className="bg-(--pv-accent) px-4 py-2.5 text-[0.85rem] font-semibold text-(--pv-on-accent)">
            {text.title(draft.name)}
          </p>
          <ul
            aria-live="polite"
            className="m-0 flex max-h-56 list-none flex-col gap-2 overflow-y-auto p-3"
          >
            {demo.messages.map((m, i) => (
              <li
                key={i}
                className={`max-w-[85%] rounded-lg px-3 py-2 text-[0.8rem] ${m.from === 'agente' ? 'self-start bg-mist text-ink' : 'self-end bg-(--pv-accent) text-(--pv-on-accent)'}`}
              >
                {m.text}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5 border-t border-line p-2.5">
            {text.quick.map((q, i) => (
              <button
                key={q}
                type="button"
                onClick={() => demo.ask(q, answers[i])}
                className="cursor-pointer rounded-full border border-line px-2.5 py-1 text-[0.72rem] font-semibold text-ink hover:border-ink"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={demo.toggleChat}
        aria-expanded={demo.chatOpen}
        className="pointer-events-auto flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-(--pv-accent) px-4 text-[0.85rem] font-semibold text-(--pv-on-accent) shadow-lg"
      >
        <span aria-hidden="true">💬</span>
        {demo.chatOpen ? text.close : text.open}
      </button>
    </div>
  )
}
