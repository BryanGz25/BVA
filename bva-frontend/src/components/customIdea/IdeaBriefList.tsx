import { customIdea as text } from '../../content/es'
import { ideaBrief, type IdeaState } from '../../utils/customIdea'

/** Líneas del resumen de la idea; lo que falta aparece como «Pendiente». */
export default function IdeaBriefList({ state }: { state: IdeaState }) {
  return (
    <dl className="m-0 flex flex-col gap-3">
      {ideaBrief(state).map((line) => (
        <div key={line.label} className="flex flex-col gap-0.5">
          <dt className="text-[0.72rem] font-semibold tracking-[0.12em] text-muted uppercase">{line.label}</dt>
          <dd className={`m-0 text-[0.925rem] leading-snug wrap-break-word ${line.value ? 'text-ink' : 'text-muted italic'}`}>
            {line.value ?? text.brief.pending}
          </dd>
        </div>
      ))}
    </dl>
  )
}
