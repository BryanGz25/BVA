import Field from './Field'
import { FIELD_INPUT_CLASS } from './formClasses'

type Props<T extends string> = {
  id: string
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  disabled?: boolean
}

/** Lista desplegable con etiqueta, con el mismo estilo que los demás campos. */
export default function SelectInput<T extends string>({ id, label, value, options, onChange, disabled }: Props<T>) {
  return (
    <Field id={id} label={label}>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}
        className={`${FIELD_INPUT_CLASS} disabled:cursor-not-allowed disabled:bg-mist`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  )
}
