import type { ReactNode } from 'react'

type FieldProps = {
  id: string
  label: string
  error?: string
  children: ReactNode
}

/** Etiqueta + control + mensaje de error, con el id enlazado para lectores de pantalla. */
export default function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[0.9rem] font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[0.875rem] text-error">
          {error}
        </p>
      )}
    </div>
  )
}
