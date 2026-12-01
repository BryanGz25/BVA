import Button from '../ui/Button'
import type { TeamMemberForm } from '../../hooks/useTeamMember'
import { account } from '../../content/es'
import type { TenantUser } from '../../services/tenantPanelService'

const { team: text } = account
const DANGER = 'border-error text-error hover:bg-error hover:text-white'

/** Enviar enlace de contraseña y desactivar (con confirmación en la propia página) o reactivar. */
export default function TeamMemberActions({ member, form }: { member: TenantUser; form: TeamMemberForm }) {
  const sending = form.state.status === 'sending'
  if (form.confirming) {
    return (
      <div role="alertdialog" aria-label={text.disable} className="flex flex-wrap items-center gap-3 rounded-md bg-[rgba(196,35,31,0.06)] p-3">
        <p className="min-w-0 flex-[1_1_16rem]">{text.confirmDisable(member.fullName)}</p>
        <Button variant="secondary" disabled={sending} onClick={() => void form.setStatus('disabled')} className={DANGER}>
          {text.confirmYes}
        </Button>
        <Button variant="ghost" autoFocus onClick={() => form.setConfirming(false)}>{text.cancel}</Button>
      </div>
    )
  }
  if (member.status !== 'active') {
    return (
      <Button variant="secondary" disabled={sending} onClick={() => void form.setStatus('active')} className="justify-self-start">
        {text.enable}
      </Button>
    )
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" disabled={sending} onClick={() => void form.sendReset()}>{text.sendReset}</Button>
      <Button variant="secondary" disabled={sending} onClick={() => form.setConfirming(true)} className={DANGER}>
        {text.disable}
      </Button>
    </div>
  )
}
