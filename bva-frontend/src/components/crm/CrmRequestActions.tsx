import StatusMessage from '../ui/StatusMessage'
import { useRequestConvert } from '../../hooks/useRequestConvert'
import { crm } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

/** Botones para llevar una solicitud al CRM. */
export default function CrmRequestActions({ id }: { id: string | number }) {
  const { sending, state, convert } = useRequestConvert(id)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={sending} onClick={() => void convert('customer')} className={SMALL_BUTTON}>{crm.requests.toCustomer}</button>
      <button type="button" disabled={sending} onClick={() => void convert('lead')} className={SMALL_BUTTON}>{crm.requests.toLead}</button>
      <StatusMessage tone={state.tone}>{state.message}</StatusMessage>
    </div>
  )
}
