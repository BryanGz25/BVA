import type { ReactNode } from 'react'
import { legal, type LegalDoc } from '../../content/es'

/** Texto fijo del sitio: resumen en palabras simples, índice y secciones. Rige si no hay versión publicada. */
export default function StaticLegalBody({
  doc,
  after,
}: {
  doc: LegalDoc
  after?: { sectionId: string; node: ReactNode }
}) {
  return (
    <>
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
        <ol className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 text-[0.925rem] max-sm:grid-cols-1">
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
    </>
  )
}
