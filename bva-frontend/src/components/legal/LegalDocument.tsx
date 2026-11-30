import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import PageHero from '../layout/PageHero'
import { LEGAL_LINKS } from '../../config/navigation'
import { PATHS } from '../../routing/paths'
import { legal, type LegalDoc } from '../../content/es'

type LegalDocumentProps = {
  title: string
  doc: LegalDoc
  /** Contenido extra que va justo después de una sección (p. ej. la tabla de cookies). */
  after?: { sectionId: string; node: ReactNode }
}

const TAB =
  'inline-flex min-h-10 items-center rounded-full border px-4 text-[0.875rem] font-semibold no-underline transition-colors duration-[160ms] ease-brand'

/**
 * Página de un documento legal: pestañas entre documentos, resumen en palabras simples,
 * índice con enlaces a cada sección y el texto completo.
 */
export default function LegalDocument({ title, doc, after }: LegalDocumentProps) {
  return (
    <>
      <PageHero compact eyebrow={doc.eyebrow} title={title} lead={legal.updatedAt} />
      <div className="bg-white shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]">
        <article className="mx-auto flex w-full max-w-[820px] flex-col gap-10 px-gutter pt-12 pb-32 leading-[1.7] [&_a]:text-blue-strong">
          <nav aria-label={legal.navLabel}>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {LEGAL_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `${TAB} ${isActive ? 'border-ink bg-ink !text-white' : 'border-line !text-ink hover:bg-mist'}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <section
            aria-labelledby="legal-summary"
            className="flex flex-col gap-3 rounded-lg border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.05)] p-6"
          >
            <h2 id="legal-summary" className="text-xl font-bold">
              {doc.summaryTitle}
            </h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {doc.summary.map((point) => (
                <li key={point} className="flex gap-3">
                  <span aria-hidden="true" className="font-bold text-blue">
                    ✓
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          <nav aria-label={legal.contents} className="rounded-lg border border-line p-6">
            <h2 className="mb-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">
              {legal.contents}
            </h2>
            <ol className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 text-[0.925rem] max-[640px]:grid-cols-1">
              {doc.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="underline-offset-[3px]">
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {doc.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="flex scroll-mt-[calc(var(--spacing-header)+1.5rem)] flex-col gap-3"
            >
              <h2 className="text-xl font-bold">{section.title}</h2>
              {section.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {section.list && (
                <ul className="m-0 flex list-disc flex-col gap-1.5 pl-6">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {after?.sectionId === section.id && after.node}
            </section>
          ))}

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
