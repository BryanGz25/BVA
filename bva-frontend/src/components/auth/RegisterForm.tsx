import AuthLinks from './AuthLinks'
import LegalChecks from './LegalChecks'
import RegisterDone from './RegisterDone'
import SelectInput from '../ui/SelectInput'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import { useRegisterForm } from '../../hooks/useRegisterForm'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'
import type { Sector } from '../../services/accountService'

const { register: text, links } = account
const SECTORS = (Object.keys(text.sectors) as Sector[]).map((value) => ({ value, label: text.sectors[value] }))

/** Formulario de alta de empresa; la lógica vive en useRegisterForm. */
export default function RegisterForm() {
  const { values, change, submit, state, created } = useRegisterForm()
  if (created) return <RegisterDone tenant={created} />
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <TextInput id="reg-company" name="organization" label={text.companyName} autoComplete="organization" maxLength={150} value={values.companyName} onChange={(e) => change('companyName', e.target.value)} required />
      <div>
        <TextInput id="reg-slug" name="slug" label={text.slug} autoComplete="off" autoCapitalize="none" maxLength={63} value={values.slug} onChange={(e) => change('slug', e.target.value.toLowerCase())} required />
        <p className="mt-2 text-[0.85rem] text-muted">{text.slugHelp}</p>
      </div>
      <SelectInput id="reg-sector" label={text.sector} value={values.sector} options={SECTORS} onChange={(v) => change('sector', v)} />
      <TextInput id="reg-name" name="name" label={text.fullName} autoComplete="name" maxLength={120} value={values.fullName} onChange={(e) => change('fullName', e.target.value)} required />
      <TextInput id="reg-email" name="email" type="email" label={text.email} autoComplete="username" maxLength={254} value={values.email} onChange={(e) => change('email', e.target.value)} required />
      <TextInput id="reg-password" name="password" type="password" label={text.password} autoComplete="new-password" value={values.password} onChange={(e) => change('password', e.target.value)} required />
      <LegalChecks values={values} onChange={change} />
      <SubmitRow state={state} label={text.submit} sendingLabel={text.sending} />
      <AuthLinks links={[{ to: PATHS.login, label: links.backToLogin }]} />
    </form>
  )
}
