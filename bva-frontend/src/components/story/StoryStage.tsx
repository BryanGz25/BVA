import BrowserWindow from '../ui/BrowserWindow'
import JourneySteps from '../ui/JourneySteps'
import { BlankVisual, BvaVisual, IdeaVisual, ModularVisual } from './StoryVisuals'
import type { StoryChapter } from '../../content/es'

const URLS: Record<StoryChapter['id'], string> = {
  bva: 'bva.cr',
  blanca: 'su-negocio.bva.cr',
  modular: 'panel.bva.cr/su-negocio',
  medida: 'bva.cr/a-la-medida',
  acompanamiento: 'bva.cr/seguimiento',
}

function Visual({ id }: { id: StoryChapter['id'] }) {
  if (id === 'bva') return <BvaVisual />
  if (id === 'blanca') return <BlankVisual />
  if (id === 'modular') return <ModularVisual />
  if (id === 'medida') return <IdeaVisual />
  return (
    <div className="h-full overflow-hidden p-5">
      <JourneySteps compact withHeading={false} current={2} />
    </div>
  )
}

type StoryStageProps = {
  chapters: readonly StoryChapter[]
  /** Capítulo visible. En celular se pasa uno solo y siempre está activo. */
  active: number
  className?: string
}

/**
 * Marco de navegador con la ilustración de cada capítulo. Todas están apiladas y la activa
 * aparece con un fundido; sus piezas se arman en orden (ver StoryVisuals).
 */
export default function StoryStage({ chapters, active, className = '' }: StoryStageProps) {
  const current = chapters[active] ?? chapters[0]
  return (
    <BrowserWindow url={URLS[current.id]} live label={current.title} className={`w-full ${className}`}>
      <div className="relative h-full min-h-[300px]">
        {chapters.map((chapter, i) => (
          <div
            key={chapter.id}
            data-active={i === active}
            aria-hidden={i !== active}
            className="group absolute inset-0 opacity-0 transition-opacity duration-[420ms] ease-brand data-[active=true]:opacity-100 motion-reduce:transition-none"
          >
            <Visual id={chapter.id} />
          </div>
        ))}
      </div>
    </BrowserWindow>
  )
}
