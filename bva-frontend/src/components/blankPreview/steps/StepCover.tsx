import TextInput from '../../ui/TextInput'
import TextArea from '../../ui/TextArea'
import ChoiceTile from '../../ui/ChoiceTile'
import ImagePicker from '../../ui/ImagePicker'
import { blankPreview } from '../../../content/es'
import { coverImage } from '../../../utils/blankPreview'
import type { LocalImage } from '../../../hooks/useLocalImage'
import type { StepProps } from './stepTypes'

type StepCoverProps = StepProps & { error: string | null; cover: LocalImage }

const { fields, covers } = blankPreview

/** Paso 4: portada. Frase, descripción, botón y foto: una de ejemplo o la suya propia. */
export default function StepCover({ draft, actions, error, cover }: StepCoverProps) {
  const options = cover.url ? [{ id: 'propia', label: fields.coverOwn }, ...covers] : covers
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
      <ImagePicker
        image={cover}
        label={fields.cover}
        uploadLabel={fields.coverUpload}
        replaceLabel={fields.coverUpload}
        removeLabel={fields.coverRemove}
      />
      <div
        role="group"
        aria-label={fields.cover}
        className="grid grid-cols-3 gap-2.5 max-[420px]:grid-cols-2"
      >
        {options.map((option) => {
          const src = option.id === 'propia' ? cover.url : coverImage(option.id, draft.template)
          return (
            <ChoiceTile
              key={option.id}
              label={option.label}
              selected={draft.cover === option.id}
              onSelect={() => actions.setField('cover', option.id)}
              className="overflow-hidden p-0"
            >
              {src ? (
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="block aspect-[4/3] w-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="block aspect-[4/3] w-full bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b)]"
                />
              )}
              <span
                aria-hidden="true"
                className="block px-2 py-1.5 text-[0.7rem] leading-tight font-semibold text-muted"
              >
                {option.label}
              </span>
            </ChoiceTile>
          )
        })}
      </div>
    </div>
  )
}
