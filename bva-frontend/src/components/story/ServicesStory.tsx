import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import StoryStage from './StoryStage'
import { useStory } from '../../hooks/useStory'
import { PATHS } from '../../routing/paths'
import { story } from '../../content/es'

const { chapters } = story
export const STORY_ID = 'como-funciona'
export const CHOICES_ID = 'caminos'

/**
 * «Cómo funciona»: recorrido por capítulos con efecto scroll. A la izquierda el texto, a la
 * derecha una ilustración fija que cambia con el capítulo del centro de la pantalla. Cada capítulo
 * tiene «Continuar» y, si aplica, un enlace para probarlo. Termina en los tres caminos.
 * En celular cada capítulo lleva su ilustración arriba del texto.
 */
export default function ServicesStory() {
  const { active, register, goTo } = useStory(chapters.length, CHOICES_ID)
  return (
    <section id={STORY_ID} className="scroll-mt-[var(--spacing-header)] bg-white py-28 max-[860px]:py-20" aria-labelledby="historia-title">
      <div className="page-container flex flex-col gap-12">
        <SectionHeading id="historia-title" eyebrow={story.eyebrow} title={story.title} lead={story.lead} />
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-14 max-[960px]:grid-cols-1">
          <ol className="m-0 flex list-none flex-col p-0">
            {chapters.map((chapter, i) => {
              const last = i === chapters.length - 1
              const on = i === active
              return (
                <li
                  key={chapter.id}
                  ref={register(i)}
                  aria-current={on ? 'step' : undefined}
                  className={`flex min-h-[78svh] flex-col justify-center gap-4 border-l-2 py-10 pl-8 transition-[border-color,opacity] duration-[420ms] ease-brand max-[960px]:min-h-0 max-[960px]:pl-5 ${on ? 'border-blue opacity-100' : 'border-line opacity-45 max-[960px]:opacity-100'}`}
                >
                  <div className="hidden max-[960px]:block">
                    <StoryStage chapters={[chapter]} active={0} className="h-[300px]" />
                  </div>
                  <span className="text-[0.75rem] font-semibold tracking-[0.14em] text-blue-strong uppercase">
                    {chapter.eyebrow} · {story.progress(i + 1, chapters.length)}
                  </span>
                  <h3 className="text-[clamp(1.5rem,3vw,2.1rem)] leading-tight">{chapter.title}</h3>
                  <p className="text-[1.05rem] text-muted">{chapter.text}</p>
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {chapter.points.map((point) => (
                      <li key={point} className="flex gap-2.5 text-[0.95rem]">
                        <span aria-hidden="true" className="font-bold text-blue">✓</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button onClick={() => goTo(i + 1)}>{last ? story.toChoices : story.next} ↓</Button>
                    {chapter.try && (
                      <Button to={PATHS[chapter.try.path]} variant="secondary">
                        {chapter.try.label}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="sticky top-[calc(var(--spacing-header)+2rem)] flex h-[min(560px,calc(100svh-var(--spacing-header)-4rem))] flex-col gap-4 self-start max-[960px]:hidden">
            <StoryStage chapters={chapters} active={active} className="flex-1" />
            <nav aria-label={story.navLabel} className="flex justify-center gap-2">
              {chapters.map((chapter, i) => (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={chapter.eyebrow}
                  aria-current={i === active ? 'step' : undefined}
                  className={`h-2 cursor-pointer rounded-full transition-[width,background-color] duration-[320ms] ease-brand ${i === active ? 'w-8 bg-blue' : 'w-2 bg-line hover:bg-muted'}`}
                />
              ))}
            </nav>
          </div>
        </div>
      </div>
    </section>
  )
}
