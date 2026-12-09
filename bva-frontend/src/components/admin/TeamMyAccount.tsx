import { useState } from 'react'
import AdminCard, { Badge } from './AdminCard'
import { BTN_LINE, BTN_MAIN, Feedback, InputField } from './LiveUi'
import type { useMyAdminAccount } from '../../hooks/useAdminTeam'
import type { AdminProfile } from '../../services/authService'
import { adminLive } from '../../content/es'

const { team } = adminLive
const text = team.mine
/** La llave en grupos de 4 se lee y se escribe mejor en el teléfono. */
const grouped = (secret: string) => secret.match(/.{1,4}/g)?.join(' ') ?? secret

type Props = { me: AdminProfile; account: ReturnType<typeof useMyAdminAccount> }

/** Mi cuenta: verificación en dos pasos (activar con un código, desactivar con otro) y contraseña. */
export default function TeamMyAccount({ me, account: a }: Props) {
  const [code, setCode] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const on = Boolean(me.twoFactor)
  return (
    <AdminCard title={text.title} lead={`${me.fullName} · ${me.email} · ${text.lead(team.roles[me.adminRole ?? 'owner'])}`}>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="grid content-start gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-sm font-semibold">{text.twoFactor}</h3>
            <Badge>{on ? team.on2fa : team.off2fa}</Badge>
          </div>
          <p className="m-0 text-sm text-dim">{text.twoFactorLead}</p>
          <p className="m-0 text-sm">{on ? text.isOn : text.isOff}</p>
          {!on && !a.setup && (
            <button type="button" disabled={a.busy} onClick={() => void a.begin()} className={`${BTN_MAIN} w-fit`}>{text.start}</button>
          )}
          {a.setup && (
            <div className="grid gap-2 rounded-lg border border-edge bg-subtle p-3">
              <span className="text-xs font-semibold">{text.key}</span>
              <code className="select-all font-mono text-base tracking-wider break-all">{grouped(a.setup.secret)}</code>
              <a href={a.setup.uri} className="text-sm font-semibold text-blue underline">{text.openApp}</a>
            </div>
          )}
          {(a.setup || on) && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                void (on ? a.turnOff(code) : a.confirm(code)).then(() => setCode(''))
              }}
              className="flex flex-wrap items-end gap-3"
            >
              <InputField label={on ? text.offCode : text.code} value={code} onChange={setCode} />
              <button type="submit" disabled={a.busy} className={on ? BTN_LINE : BTN_MAIN}>{on ? text.turnOff : text.confirm}</button>
            </form>
          )}
        </section>
        <form
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            if (await a.password(current, next)) {
              setCurrent('')
              setNext('')
            }
          }}
          className="grid content-start gap-3"
        >
          <h3 className="m-0 text-sm font-semibold">{text.password}</h3>
          <InputField label={text.current} type="password" value={current} onChange={setCurrent} />
          <InputField label={text.next} type="password" value={next} onChange={setNext} />
          <button type="submit" disabled={a.busy} className={`${BTN_LINE} w-fit`}>{text.save}</button>
        </form>
      </div>
      <div className="mt-4"><Feedback state={a.state} /></div>
    </AdminCard>
  )
}
