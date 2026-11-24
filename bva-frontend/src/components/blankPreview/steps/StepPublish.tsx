import Button from '../../ui/Button'
import { blankPreview } from '../../../content/es'
import { PREVIEW_DOMAIN } from '../../../config/blankPreview'
import { onlyDigits, slugify, type PublishState } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

type StepPublishProps = StepProps & {
  publishState: PublishState
  stage: number
  onPublish: () => void
  onWant: () => void
}

const { publish: text } = blankPreview

/** Paso 7: resumen, publicación simulada y paso a contacto con la elección ya escrita. */
export default function StepPublish({ draft, actions, publishState, stage, onPublish, onWant }: StepPublishProps) {
  const template = blankPreview.templates.find((t) => t.id === draft.template)
  const digits = onlyDigits(draft.whatsapp)
  const rows: [string, string][] = [
    [text.summary.business, template?.label ?? '—'],
    [text.summary.brand, draft.name],
    [text.summary.color, draft.color.toUpperCase()],
    [text.summary.items, String(draft.items.filter((i) => i.name.trim()).length)],
    [text.summary.contact, digits.length === 8 ? `+506 ${digits.slice(0, 4)} ${digits.slice(4)}` : text.summary.none],
  ]

  if (publishState === 'done') {
    return (
      <div className="flex flex-col gap-5 rounded-md border border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] p-5 animate-[rise_520ms_var(--ease-brand)_both]" role="status">
        <p className="font-display text-[1.35rem] font-bold">{text.doneTitle}</p>
        <p className="text-muted">{text.doneText}</p>
        <div className="flex flex-col gap-1">
          <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{text.urlLabel}</span>
          <span className="font-semibold break-all text-success">
            {slugify(draft.name)}.{PREVIEW_DOMAIN}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <Button onClick={onWant} className="w-full">{text.want}</Button>
          <Button variant="secondary" onClick={actions.editAgain} className="w-full">{text.keepEditing}</Button>
        </div>
      </div>
    )
  }

  const publishing = publishState === 'publishing'
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-md border border-line bg-white p-5">
        <p className="mb-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">{text.summaryTitle}</p>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[0.95rem]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="m-0 font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Button onClick={onPublish} disabled={publishing} className="w-full" aria-describedby="pv-publish-status">
        {publishing ? text.stages[stage] : text.button}
      </Button>
      <div id="pv-publish-status" role="status" className="flex flex-col gap-2">
        {publishing && (
          <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className="h-full rounded-full bg-blue transition-[width] duration-[900ms] ease-linear"
              style={{ width: `${((stage + 1) / text.stages.length) * 100}%` }}
            />
          </div>
        )}
        {publishing && <span className="sr-only">{text.stages[stage]}</span>}
      </div>
    </div>
  )
}
