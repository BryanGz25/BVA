import { useId } from 'react'
import StatusMessage from '../ui/StatusMessage'
import { useCrmForm } from '../../hooks/useCrmForm'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { crm } from '../../content/es'
import type { CrmField, CrmRow } from '../../utils/crm'
import CrmFieldControl from './CrmFieldControl'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

type Props = {
  title: string
  method: 'POST' | 'PATCH'
  path: string
  fields: CrmField[]
  row?: CrmRow
  extra?: Record<string, unknown>
  onDone: () => void
  onCancel: () => void
}

/** Formulario de alta o edición de un registro del panel. */
export default function CrmForm({ title, onCancel, ...options }: Props) {
  const id = useId()
  const { values, change, submit, sending, error } = useCrmForm(options)
  const ref = useFocusOnMount<HTMLHeadingElement>()
  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
      className="grid gap-4 rounded-md border border-fg bg-subtle p-4 sm:grid-cols-2"
    >
      <h3 ref={ref} tabIndex={-1} id={`${id}-title`} className="scroll-mt-28 font-display text-lg font-semibold wrap-break-word sm:col-span-2">{title}</h3>
      {options.fields.map((field) => (
        <CrmFieldControl key={field.name} id={`${id}-${field.name}`} field={field} values={values} onChange={change} />
      ))}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={sending} className={PRIMARY_BUTTON}>{sending ? crm.saving : crm.save}</button>
        <button type="button" onClick={onCancel} className={SMALL_BUTTON}>{crm.cancel}</button>
        <StatusMessage tone="error">{error}</StatusMessage>
      </div>
    </form>
  )
}
