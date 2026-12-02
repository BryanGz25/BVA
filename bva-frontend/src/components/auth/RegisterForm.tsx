import { useRef } from 'react'
import Button from '../ui/Button'
import StatusMessage from '../ui/StatusMessage'
import TextInput from '../ui/TextInput'
import ChoiceChips from './ChoiceChips'
import LegalChecks from './LegalChecks'
import PasswordField from './PasswordField'
import RegisterDone from './RegisterDone'
import { useFocusOnChange } from '../../hooks/useFocusOnChange'
import { SECTOR_COLORS } from '../../utils/authPass'
import { account } from '../../content/es'
import type { RegisterFormApi } from '../../hooks/useRegisterForm'
import type { Sector } from '../../services/accountService'

const { register: text } = account
const SECTORS = (Object.keys(text.sectors) as Sector[]).map((value) => ({ value, label: text.sectors[value], color: SECTOR_COLORS[value] }))

/** Alta de empresa en dos pasos; la lógica vive en useRegisterForm (la página la comparte con la tarjeta). */
export default function RegisterForm({ form }: { form: RegisterFormApi }) {
  const { values, change, step, back, submit, state, created } = form
  const titleRef = useRef<HTMLHeadingElement>(null)
  useFocusOnChange(titleRef, step)
  if (created) return <RegisterDone tenant={created} />
  const sending = state.status === 'sending'

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 ref={titleRef} tabIndex={-1} className="text-xl outline-none">{text.steps[step]}</h2>
          <span className="text-[0.8rem] font-semibold text-muted">{text.stepOf(step + 1, text.steps.length)}</span>
        </div>
        <div aria-hidden="true" className="grid grid-cols-2 gap-1.5">
          {text.steps.map((label, i) => (
            <span key={label} className={`h-1.5 rounded-full transition-colors duration-[520ms] ${i <= step ? 'bg-blue' : 'bg-line'}`} />
          ))}
        </div>
      </div>

      {step === 0 ? (
        <div key="empresa" className="flex flex-col gap-4 animate-slide-in">
          <TextInput id="reg-company" name="organization" label={text.companyName} autoComplete="organization" maxLength={150} value={values.companyName} onChange={(e) => change('companyName', e.target.value)} required />
          <div>
            <TextInput id="reg-slug" name="slug" label={text.slug} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={63} value={values.slug} onChange={(e) => change('slug', e.target.value.toLowerCase())} required />
            <p className="mt-2 text-[0.85rem] text-muted">{text.slugHelp}</p>
          </div>
          <ChoiceChips label={text.sector} value={values.sector} options={SECTORS} onChange={(v) => change('sector', v)} />
        </div>
      ) : (
        <div key="acceso" className="flex flex-col gap-4 animate-slide-in">
          <TextInput id="reg-name" name="name" label={text.fullName} autoComplete="name" maxLength={120} value={values.fullName} onChange={(e) => change('fullName', e.target.value)} required />
          <TextInput id="reg-email" name="email" type="email" label={text.email} autoComplete="username" maxLength={254} value={values.email} onChange={(e) => change('email', e.target.value)} required />
          <PasswordField id="reg-password" label={text.password} autoComplete="new-password" value={values.password} onChange={(e) => change('password', e.target.value)} />
          <LegalChecks values={values} onChange={change} />
        </div>
      )}

      <div className="flex items-center gap-3">
        {step === 1 && (
          <Button variant="ghost" onClick={back} disabled={sending}>
            ← {text.back}
          </Button>
        )}
        <Button type="submit" disabled={sending} className="flex-1">
          {step === 0 ? `${text.next} →` : sending ? text.sending : text.submit}
        </Button>
      </div>
      <div>
        <StatusMessage tone={state.status === 'error' ? 'error' : 'neutral'}>{state.message}</StatusMessage>
      </div>
    </form>
  )
}
