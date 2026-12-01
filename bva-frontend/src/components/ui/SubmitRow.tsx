import Button from './Button'
import StatusMessage from './StatusMessage'
import type { SubmitState } from '../../hooks/useSubmit'

type Props = { state: SubmitState; label: string; sendingLabel: string; className?: string }

/** Botón de envío con el mensaje del resultado al lado. */
export default function SubmitRow({ state, label, sendingLabel, className = '' }: Props) {
  const sending = state.status === 'sending'
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Button type="submit" disabled={sending}>
        {sending ? sendingLabel : label}
      </Button>
      <StatusMessage tone={state.status === 'ok' ? 'ok' : state.status === 'error' ? 'error' : 'neutral'}>{state.message}</StatusMessage>
    </div>
  )
}
