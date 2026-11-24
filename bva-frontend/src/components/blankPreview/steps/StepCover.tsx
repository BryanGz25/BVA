import TextInput from '../../ui/TextInput'
import TextArea from '../../ui/TextArea'
import ChoiceTile from '../../ui/ChoiceTile'
import { blankPreview } from '../../../content/es'
import { coverImage } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

const { fields, covers } = blankPreview

/** Paso 4: portada. Frase principal, descripción, texto del botón y foto de fondo. */
export default function StepCover({ draft, actions, error }: StepProps & { error: string | null }) {
  return (
    <div className="flex flex-col gap-5">
      <TextInput
        id="pv-headline"
        name="headline"
        label={fields.headline}
        value={draft.headline}
        onChange={(event) => actions.setField('headline', event.target.value)}
        error={error ?? undefined}
        required
      />
      <TextArea
        id="pv-lead"
        name="lead"
        label={fields.lead}
        rows={3}
        value={draft.lead}
        onChange={(event) => actions.setField('lead', event.target.value)}
      />
      <TextInput
        id="pv-cta"
        name="ctaLabel"
        label={fields.ctaLabel}
        value={draft.ctaLabel}
        onChange={(event) => actions.setField('ctaLabel', event.target.value)}
      />
      <div role="group" aria-label={fields.cover} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">{fields.cover}</span>
        <div className="grid grid-cols-3 gap-2.5 max-[420px]:grid-cols-2">
          {covers.map((cover) => {
            const src = coverImage(cover.id)
            return (
              <ChoiceTile
                key={cover.id}
                label={cover.label}
                selected={draft.cover === cover.id}
                onSelect={() => actions.setField('cover', cover.id)}
                className="overflow-hidden p-0"
              >
                {src ? (
                  <img src={src} alt="" loading="lazy" className="block aspect-[4/3] w-full object-cover" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="block aspect-[4/3] w-full bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b)]"
                  />
                )}
                <span aria-hidden="true" className="block px-2 py-1.5 text-[0.7rem] leading-tight font-semibold text-muted">
                  {cover.label}
                </span>
              </ChoiceTile>
            )
          })}
        </div>
      </div>
    </div>
  )
}
