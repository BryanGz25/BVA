import { useState } from 'react'
import { BTN_MAIN, InputField, SelectField } from './LiveUi'
import type { AdminRole } from '../../services/authService'
import type { NewTeamMember } from '../../services/adminTeamService'
import { adminLive } from '../../content/es'

const { team: text } = adminLive
const EMPTY: NewTeamMember = { fullName: '', email: '', adminRole: 'support', password: '' }

/** Alta de una persona del equipo con contraseña temporal. El servidor valida correo y largo. */
export default function TeamNewMember({ busy, onCreate }: { busy: boolean; onCreate: (input: NewTeamMember) => Promise<boolean> }) {
  const [values, setValues] = useState(EMPTY)
  const set = (key: keyof NewTeamMember) => (value: string) => setValues((current) => ({ ...current, [key]: value }))
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        if (await onCreate({ ...values, fullName: values.fullName.trim(), email: values.email.trim() })) setValues(EMPTY)
      }}
      className="mt-6 grid gap-3 border-t border-edge pt-5"
    >
      <h3 className="m-0 text-sm font-semibold">{text.add}</h3>
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InputField label={text.name} value={values.fullName} onChange={set('fullName')} />
        <InputField label={text.email} type="email" value={values.email} onChange={set('email')} />
        <SelectField label={text.head[1]} value={values.adminRole} onChange={(v) => set('adminRole')(v as AdminRole)}>
          {(Object.keys(text.roles) as AdminRole[]).map((role) => (
            <option key={role} value={role}>{text.roles[role]}</option>
          ))}
        </SelectField>
        <InputField label={text.password} type="password" value={values.password} onChange={set('password')} />
      </div>
      <p className="m-0 text-xs text-dim">{text.roleHelp[values.adminRole]} {text.passwordHelp}</p>
      <button type="submit" disabled={busy} className={`${BTN_MAIN} w-fit`}>{text.create}</button>
    </form>
  )
}
