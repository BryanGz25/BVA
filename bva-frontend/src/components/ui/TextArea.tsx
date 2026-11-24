import { memo, type ChangeEvent } from 'react'
import Field from './Field'
import { FIELD_INPUT_CLASS } from './formClasses'

type TextAreaProps = {
  id: string
  name: string
  label: string
  error?: string
  value: string
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  rows?: number
  required?: boolean
}

/** Área de texto con etiqueta y error. */
function TextAreaBase({ id, name, label, error, value, onChange, rows = 4, required }: TextAreaProps) {
  return (
    <Field id={id} label={label} error={error}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={value}
        onChange={onChange}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${FIELD_INPUT_CLASS} min-h-30 resize-y`}
      />
    </Field>
  )
}

const TextArea = memo(TextAreaBase)
export default TextArea
