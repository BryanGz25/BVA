import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import PageHero from '../layout/PageHero'
import { LEGAL_LINKS } from '../../config/navigation'
import { PATHS } from '../../routing/paths'
import { legal, type LegalDoc } from '../../content/es'
import type { PublishedLegal } from '../../services/legalService'
import PublishedLegalBody from './PublishedLegalBody'
import StaticLegalBody from './StaticLegalBody'

type LegalDocumentProps = {
  title: string
  doc: LegalDoc
  /** Contenido extra que va justo después de una sección (p. ej. la tabla de cookies). */
  after?: { sectionId: string; node: ReactNode }
  /** Versión publicada desde /admin: si existe, rige y reemplaza al texto fijo. */
  published?: PublishedLegal | null
}

const DAY = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })

const TAB =
  'inline-flex min-h-10 items-center rounded-full border px-4 text-[0.875rem] font-semibold no-underline transition-colors duration-160 ease-brand'

/**
 * Página de un documento legal: pestañas entre documentos, resumen en palabras simples,
 * índice con enlaces a cada sección y el texto completo.
 */
export default function LegalDocument({ title, doc, after, published }: LegalDocumentProps) {
  const lead = published
    ? legal.publishedLead(published.version, DAY.format(new Date(published.publishedAt)))
    : legal.updatedAt
  return (
    <>
      <PageHero compact eyebrow={doc.eyebrow} title={title} lead={lead} />
      <div className="bg-white shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]">
        <article className="mx-auto flex w-full max-w-205 flex-col gap-10 px-gutter pt-12 pb-32 leading-[1.7] [&_a]:text-blue-strong">
          <nav aria-label={legal.navLabel}>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {LEGAL_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `${TAB} ${isActive ? 'border-ink bg-ink text-white!' : 'border-line text-ink! hover:bg-mist'}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {published ? (
            <>
              <PublishedLegalBody doc={published} />
              {after?.node}
            </>
          ) : (
            <StaticLegalBody doc={doc} after={after} />
          )}

          <footer className="flex flex-col gap-3 border-t border-line pt-6 text-muted">
            <p>{legal.questions}</p>
            <p className="rounded-md bg-mist p-4 text-[0.875rem]">{legal.reviewNotice}</p>
            <p>
              <Link to={PATHS.home}>{legal.backHome}</Link>
            </p>
          </footer>
        </article>
      </div>
    </>
  )
}
