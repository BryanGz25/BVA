import Button from '../ui/Button'
import IdeaBriefList from './IdeaBriefList'
import { PATHS } from '../../routing/paths'
import { customIdea as text } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

/**
 * «Su idea en una hoja»: el resumen que se arma en vivo mientras la persona responde y, debajo,
 * la sugerencia del camino más simple que la resuelve (blanca, modular o a la medida).
 */
export default function IdeaBrief({ api }: { api: CustomIdeaApi }) {
  const { state, suggestion } = api
  const advice = suggestion ? text.suggestion[suggestion] : null
  const alternative =
    suggestion === 'blanca'
      ? { to: PATHS.blankPreview, label: text.suggestion.blanca.cta }
      : suggestion === 'modular'
        ? { to: PATHS.modularPlan, label: text.suggestion.modular.cta }
        : null
  return (
    <aside aria-label={text.brief.title} className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-lg border border-line bg-white p-6 shadow-[0_24px_60px_-30px_rgba(10,10,11,0.25)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,var(--color-blue),#7a95ff)]" />
        <p className="mb-1 font-display text-[1.2rem] font-bold">{text.brief.title}</p>
        <p className="mb-5 text-[0.85rem] text-muted">{text.brief.empty}</p>
        <IdeaBriefList state={state} />
      </div>
      {advice && (
        <div
          key={suggestion}
          role="status"
          className={`flex flex-col gap-2 rounded-lg border p-5 animate-[rise_420ms_var(--ease-brand)_both] ${suggestion === 'medida' ? 'border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)]' : 'border-[rgba(47,91,255,0.3)] bg-[rgba(47,91,255,0.06)]'}`}
        >
          <p className="font-semibold">{advice.title}</p>
          <p className="text-[0.875rem] leading-snug text-muted">{advice.text}</p>
          {alternative && (
            <Button to={alternative.to} variant="secondary" className="mt-1 self-start">
              {alternative.label}
            </Button>
          )}
        </div>
      )}
    </aside>
  )
}
