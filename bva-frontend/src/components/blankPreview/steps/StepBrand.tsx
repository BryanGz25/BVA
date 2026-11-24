import type { ChangeEvent } from 'react'
import TextInput from '../../ui/TextInput'
import ChoiceTile from '../../ui/ChoiceTile'
import PreviewLogo from '../PreviewLogo'
import { blankPreview } from '../../../content/es'
import type { LogoShape } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

type StepBrandProps = StepProps & {
  error: string | null
  logo: {
    logoUrl: string | null
    error: string | null
    onFile: (event: ChangeEvent<HTMLInputElement>) => void
    removeLogo: () => void
  }
}

const { fields } = blankPreview
const SHAPES: LogoShape[] = ['circle', 'square']
const UPLOAD_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center rounded-md border border-ink px-4 text-[0.9rem] font-semibold transition-colors duration-[160ms] ease-brand hover:bg-ink hover:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue has-[:focus-visible]:outline-offset-2'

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

      <div className="flex flex-col gap-3">
        <span className="text-[0.9rem] font-semibold">{fields.logo}</span>
        <div className="flex flex-wrap items-center gap-4">
          <PreviewLogo name={draft.name} url={logo.logoUrl} shape={draft.logoShape} size={56} />
          <label className={UPLOAD_CLASS}>
            {logo.logoUrl ? fields.logoReplace : fields.logoButton}
            <input type="file" accept="image/*" onChange={logo.onFile} className="sr-only" />
          </label>
          {logo.logoUrl && (
            <button type="button" onClick={logo.removeLogo} className="cursor-pointer text-[0.9rem] font-semibold text-muted underline underline-offset-4 hover:text-ink">
              {fields.logoRemove}
            </button>
          )}
        </div>
        <p className={`text-[0.8rem] ${logo.error ? 'text-error' : 'text-muted'}`} role={logo.error ? 'alert' : undefined}>
          {logo.error ?? fields.logoHelp}
        </p>
      </div>

      <div role="group" aria-label={fields.shape} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">{fields.shape}</span>
        <div className="flex gap-3">
          {SHAPES.map((shape) => (
            <ChoiceTile
              key={shape}
              selected={draft.logoShape === shape}
              onSelect={() => actions.setShape(shape)}
              className="flex items-center gap-3 px-4 py-3 pr-9"
            >
              <PreviewLogo name={draft.name} url={logo.logoUrl} shape={shape} size={32} />
              <span className="text-[0.9rem] font-semibold">{fields.shapes[shape]}</span>
            </ChoiceTile>
          ))}
        </div>
      </div>
    </div>
  )
}
