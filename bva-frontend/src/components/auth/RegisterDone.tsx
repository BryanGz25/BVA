import Button from '../ui/Button'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'
import type { RegisterReply } from '../../services/accountService'

const { register: text } = account
// La fecha llega como AAAA-MM-DD: se muestra en UTC para que no cambie de día.
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Confirmación del registro, con el identificador para ingresar. */
export default function RegisterDone({ tenant }: { tenant: RegisterReply['tenant'] }) {
  const ref = useFocusOnMount<HTMLDivElement>()
  return (
    <div ref={ref} tabIndex={-1} role="status" className="flex flex-col gap-3 outline-none">
      <h2 className="font-display text-xl font-semibold">{text.doneTitle}</h2>
      <p>{text.done(tenant.name, DATE.format(new Date(tenant.trialEndsAt)))}</p>
      <p className="text-sm text-muted">{text.doneHint(tenant.slug)}</p>
      <Button to={PATHS.login} className="self-start">{text.goLogin}</Button>
    </div>
  )
}
