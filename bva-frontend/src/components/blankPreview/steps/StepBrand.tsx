import TextInput from '../../ui/TextInput'
import ChoiceTile from '../../ui/ChoiceTile'
import ImagePicker from '../../ui/ImagePicker'
import PreviewLogo from '../../ui/PreviewLogo'
import { blankPreview } from '../../../content/es'
import type { LogoShape } from '../../../utils/blankPreview'
import type { LocalImage } from '../../../hooks/useLocalImage'
import type { StepProps } from './stepTypes'

type StepBrandProps = StepProps & { error: string | null; logo: LocalImage }

const { fields } = blankPreview
const SHAPES: LogoShape[] = ['circle', 'square']

/** Paso 2: nombre y logo. Sin logo se usan las iniciales con el color de la marca. */
export default function StepBrand({ draft, actions, error, logo }: StepBrandProps) {
  return (
    <div className="flex flex-col gap-6">
      <TextInput
        id="pv-name"
        name="name"
        label={fields.name}
        value={draft.name}
        onChange={(event) => actions.setField('name', event.target.value)}
        error={error ?? undefined}
        autoComplete="organization"
        required
      />

      <ImagePicker
        image={logo}
        label={fields.logo}
        uploadLabel={fields.logoButton}
        replaceLabel={fields.logoReplace}
        removeLabel={fields.logoRemove}
        preview={<PreviewLogo name={draft.name} url={logo.url} shape={draft.logoShape} size={56} />}
      />

      <div role="group" aria-label={fields.shape} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">
          {fields.shape}
        </span>
        <div className="flex gap-3">
          {SHAPES.map((shape) => (
            <ChoiceTile
              key={shape}
              selected={draft.logoShape === shape}
              onSelect={() => actions.setShape(shape)}
              className="flex items-center gap-3 px-4 py-3 pr-9"
            >
              <PreviewLogo name={draft.name} url={logo.url} shape={shape} size={32} />
              <span className="text-[0.9rem] font-semibold">{fields.shapes[shape]}</span>
            </ChoiceTile>
          ))}
        </div>
      </div>
    </div>
  )
}
