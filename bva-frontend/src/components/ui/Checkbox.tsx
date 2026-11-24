import { memo, type ChangeEvent, type ReactNode } from 'react'

type CheckboxProps = {
  id: string
  name: string
  label: ReactNode
  help?: string
  error?: string
  checked: boolean
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  /** Va después de la etiqueta (p. ej. un enlace a la política de privacidad). */
  children?: ReactNode
}

/**
 * Casilla con etiqueta, texto de ayuda y error. `children` va después de la etiqueta
 * (p. ej. un enlace a la política de privacidad).
 */
function CheckboxBase({ id, name, label, help, error, checked, onChange, children }: CheckboxProps) {
  const describedBy =
    [help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
  return (
    <div className="grid grid-cols-[24px_1fr] gap-3 text-[0.925rem]">
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="mt-0.5 size-5 accent-blue"
      />
      <div>
        <label htmlFor={id}>{label}</label> {children}
        {help && (
          <p id={`${id}-help`} className="mt-1 text-[0.85rem] text-muted">
            {help}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="text-[0.875rem] text-error">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

const Checkbox = memo(CheckboxBase)
export default Checkbox
