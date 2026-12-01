import { clientSite } from '../../content/es'
import type { SiteDemo, SiteLegalDoc } from '../../hooks/useSiteDemo'

const { legal } = clientSite

/** Enlaces legales del pie de la página del cliente; el chat solo cuando el sitio tiene agente. */
export function SiteLegalLinks({ demo, withAi }: { demo: SiteDemo; withAi: boolean }) {
  const docs: SiteLegalDoc[] = withAi ? ['privacidad', 'cookies', 'ia'] : ['privacidad', 'cookies']
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0">
      {docs.map((doc) => (
        <li key={doc}>
          <button
            type="button"
            onClick={() => demo.openLegal(doc)}
            aria-expanded={demo.legal === doc}
            className="cursor-pointer text-white underline decoration-line-dark underline-offset-4 hover:decoration-white"
          >
            {legal.nav[doc]}
          </button>
        </li>
      ))}
    </ul>
  )
}

/**
 * Aviso legal de la página del cliente, generado con su nombre: privacidad (el negocio es el
 * responsable y BVA el encargado), cookies y uso de IA. Se abre sobre el pie de la página.
 */
export function SiteLegalPanel({ demo, name, contact }: { demo: SiteDemo; name: string; contact: string }) {
  if (!demo.legal) return null
  const doc = legal.docs[demo.legal]
  return (
    <section
      role="region"
      aria-label={doc.title}
      className="flex flex-col gap-3 border-t border-line-dark bg-ink-soft px-5 py-6 text-[0.85rem] leading-relaxed text-[rgba(255,255,255,0.82)] animate-[fade-in_240ms_ease-out_both] @2xl:px-10"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-white">{doc.title}</p>
        <button type="button" onClick={demo.closeLegal} className="cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-white hover:bg-white/10">
          {legal.close}
        </button>
      </div>
      {doc.body({ name, contact }).map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p className="text-[0.75rem] text-muted-on-dark">{legal.poweredBy}</p>
    </section>
  )
}
