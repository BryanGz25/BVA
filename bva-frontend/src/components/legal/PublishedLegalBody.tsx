import type { PublishedLegal } from '../../services/legalService'
import { legalParagraphs } from '../../utils/legalText'

/** Texto de la versión publicada desde /admin (texto plano: un párrafo por cada línea en blanco). */
export default function PublishedLegalBody({ doc }: { doc: PublishedLegal }) {
  return (
    <section aria-label={doc.title} className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{doc.title}</h2>
      {legalParagraphs(doc.body).map((paragraph, i) => (
        <p key={i} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </section>
  )
}
