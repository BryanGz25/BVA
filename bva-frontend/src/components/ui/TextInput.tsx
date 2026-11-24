import { memo, type ChangeEvent, type InputHTMLAttributes } from 'react'
import Field from './Field'
import { FIELD_INPUT_CLASS } from './formClasses'

type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  id: string
  name: string
  label: string
  error?: string
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

/** Campo de texto de una línea con etiqueta y error. `error` se anuncia al lector de pantalla. */
function TextInputBase({ id, name, label, error, value, onChange, required, ...rest }: TextInputProps) {
  return (
    <Field id={id} label={label} error={error}>
      <input
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={FIELD_INPUT_CLASS}
        {...rest}
      />
    </Field>
  )
}

const TextInput = memo(TextInputBase)
export default TextInput
