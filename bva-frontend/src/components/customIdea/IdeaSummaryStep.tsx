import Button from '../ui/Button'
import JourneySteps from '../ui/JourneySteps'
import IdeaBriefList from './IdeaBriefList'
import { customIdea as text } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

/** Último paso: la idea completa, qué pasa después y el botón para enviarla. */
export default function IdeaSummaryStep({ api }: { api: CustomIdeaApi }) {
  return (
    <div className="flex flex-col gap-5">
      {/* En celular la hoja de la idea queda más abajo: aquí se repite para revisarla antes de enviar. */}
      <div className="hidden rounded-md border border-line bg-mist p-4 max-[1023px]:block">
        <IdeaBriefList state={api.state} />
      </div>
      <div className="flex flex-col gap-3">
        <Button onClick={api.send} className="w-full">
          {text.summary.send}
        </Button>
        <Button variant="secondary" onClick={() => api.actions.goTo(0)} className="w-full">
          {text.summary.edit}
        </Button>
      </div>
      <div className="rounded-md border border-line p-4">
        <JourneySteps compact />
      </div>
    </div>
  )
}
