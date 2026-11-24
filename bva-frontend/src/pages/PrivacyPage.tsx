import { Link } from 'react-router-dom'
import PageHero from '../components/layout/PageHero'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { pages, privacy } from '../content/es'

/** /privacidad: política de privacidad (borrador hasta que la revise un abogado). */
export default function PrivacyPage() {
  usePageMeta({ title: pages.privacy.title, description: pages.privacy.description, noindex: true })
  return (
    <>
      <PageHero eyebrow="Legal" title={pages.privacy.title} lead={privacy.updatedAt} />
      {/* Fondo claro de borde a borde sobre el fondo 3D del sitio. */}
      <article className="mx-auto flex w-full max-w-[760px] flex-col gap-8 bg-white px-gutter pt-16 pb-32 leading-[1.65] shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)] [&_a]:text-blue-strong">
        <p className="rounded-md border-2 border-blue bg-mist p-4">
          <strong>Borrador para revisión.</strong> {privacy.draftNotice}
        </p>
        {privacy.sections.map((section) => (
          <section key={section.title} className="flex flex-col gap-2">
            <h2 className="text-xl font-bold">{section.title}</h2>
            <p>{section.text}</p>
          </section>
        ))}
        <p>
          <Link to={PATHS.home}>Volver al inicio</Link>
        </p>
      </article>
    </>
  )
}
