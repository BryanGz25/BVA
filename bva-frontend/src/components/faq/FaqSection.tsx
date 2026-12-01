import { Link } from 'react-router-dom'
import SectionHeading from '../ui/SectionHeading'
import { useJsonLd } from '../../hooks/useJsonLd'
import { PATHS } from '../../routing/paths'
import { faqJsonLd } from '../../utils/seo'
import { faq as text } from '../../content/es'

/** Preguntas frecuentes (desplegables nativos) con sus datos estructurados FAQPage. */
export default function FaqSection() {
  useJsonLd('ld-faq', faqJsonLd(text.items))
  return (
    <section id="preguntas" className="scroll-mt-[var(--spacing-header)] bg-white py-24 max-[860px]:py-16" aria-labelledby="preguntas-title">
      <div className="page-container grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div className="col-[1/span_4] flex flex-col gap-4 max-[960px]:col-[1/-1]">
          <SectionHeading id="preguntas-title" eyebrow={text.eyebrow} title={text.title} size="lg" />
          <p className="text-muted">
            {text.more}{' '}
            <Link to={PATHS.contact} className="font-semibold text-blue-strong">
              {text.moreCta}
            </Link>
          </p>
        </div>
        <div className="col-[6/span_7] flex flex-col gap-3 max-[960px]:col-[1/-1]">
          {text.items.map((item) => (
            <details key={item.q} className="group rounded-md border border-line bg-white">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold">
                {item.q}
                <span aria-hidden="true" className="text-[1.4rem] text-blue transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="px-5 pb-5 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
