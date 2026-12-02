import type { ChangeEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import Field from '../ui/Field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { usePasswordField } from '../../hooks/usePasswordField'
import { login } from '../../content/es'

type Props = {
  id: string
  label: string
  value: string
  autoComplete: 'current-password' | 'new-password'
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

const { form: text } = login

/** Contraseña con botón para mostrarla y aviso de mayúsculas activadas. */
export default function PasswordField({ id, label, value, autoComplete, onChange }: Props) {
  const field = usePasswordField()
  return (
    <Field id={id} label={label}>
      <div className="relative">
        <input
          id={id}
          name="password"
          type={field.visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onKeyDown={field.onKey}
          onKeyUp={field.onKey}
          onBlur={field.onBlur}
          required
          aria-describedby={field.capsLock ? `${id}-caps` : undefined}
          className={`${FIELD_INPUT_CLASS} pr-14 [&::-ms-reveal]:hidden`}
        />
        <button
          type="button"
          onClick={field.toggle}
          aria-pressed={field.visible}
          aria-label={field.visible ? text.hidePassword : text.showPassword}
          className="absolute inset-y-1 right-1 grid w-11 cursor-pointer place-items-center rounded-sm text-muted transition-colors hover:bg-mist hover:text-ink"
        >
          {field.visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
        </button>
      </div>
      {field.capsLock && (
        <p id={`${id}-caps`} className="text-[0.8rem] font-semibold text-[#b45309] animate-[fade-in_200ms_ease-out_both]">
          ⇪ {text.capsLock}
        </p>
      )}
    </Field>
  )
}
