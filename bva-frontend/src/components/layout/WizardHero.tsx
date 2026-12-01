import SectionHeading from '../ui/SectionHeading'

type WizardHeroProps = {
  eyebrow: string
  title: string
  lead: string
  badges: readonly string[]
}

/** Cabecera oscura y compacta de las páginas con asistente (vista previa y plan modular). */
export default function WizardHero({ eyebrow, title, lead, badges }: WizardHeroProps) {
  return (
    <section
      className="bg-[radial-gradient(circle_at_85%_0%,rgba(47,91,255,0.28),transparent_45%),var(--color-ink)] pt-[calc(var(--spacing-header)+2rem)] pb-8 text-white max-[640px]:pt-[calc(var(--spacing-header)+1.25rem)] max-[640px]:pb-6"
      aria-labelledby="page-title"
    >
      <div className="page-container flex flex-col gap-4 animate-[rise_600ms_var(--ease-brand)_both]">
        <SectionHeading as="h1" id="page-title" eyebrow={eyebrow} title={title} lead={lead} onDark size="lg" />
        {/* En celular las insignias se ocultan: el asistente queda a la vista antes. */}
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0 max-[640px]:hidden">
          {badges.map((badge) => (
            <li
              key={badge}
              className="rounded-full border border-line-dark bg-[rgba(255,255,255,0.04)] px-3.5 py-1.5 text-[0.8rem] font-semibold text-muted-on-dark"
            >
              {badge}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
