import TextInput from '../../ui/TextInput'
import { blankPreview } from '../../../content/es'
import type { StepProps } from './stepTypes'

const { fields } = blankPreview

/** Paso 6: WhatsApp, horario y dirección que aparecen en la sección de contacto. */
export default function StepContact({
  draft,
  actions,
  error,
}: StepProps & { error: string | null }) {
  return (
    <div className="flex flex-col gap-5">
      <TextInput
        id="pv-whatsapp"
        name="whatsapp"
        type="tel"
        inputMode="numeric"
        placeholder="8888 8888"
        label={fields.whatsapp}
        value={draft.whatsapp}
        onChange={(event) => actions.setField('whatsapp', event.target.value)}
        error={error ?? undefined}
      />
      <TextInput
        id="pv-hours"
        name="hours"
        label={fields.hours}
        value={draft.hours}
        onChange={(event) => actions.setField('hours', event.target.value)}
      />
      <TextInput
        id="pv-address"
        name="address"
        label={fields.address}
        value={draft.address}
        onChange={(event) => actions.setField('address', event.target.value)}
      />
    </div>
  )
}
