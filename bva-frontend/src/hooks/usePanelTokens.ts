import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { createAgentToken, fetchAgentTokens, revokeAgentToken } from '../services/panelExtrasService'
import { panelExtras } from '../content/es'

const EMPTY = { name: '', days: '90', agents: [] as string[] }

/**
 * Tokens de agente (owner o admin): listar, crear y revocar. El valor completo vive solo en memoria,
 * se muestra una vez tras crearlo y desaparece al descartarlo o salir de la pantalla.
 */
export function usePanelTokens() {
  const tokens = useResource(fetchAgentTokens)
  const action = useAction(panelExtras.tokens.failed)
  const [form, setForm] = useState(EMPTY)
  const [secret, setSecret] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const change = useCallback((key: 'name' | 'days', value: string) => setForm((f) => ({ ...f, [key]: value })), [])
  const toggleAgent = useCallback(
    (code: string) =>
      setForm((f) => ({ ...f, agents: f.agents.includes(code) ? f.agents.filter((c) => c !== code) : [...f.agents, code] })),
    [],
  )

  const create = async () => {
    const days = Number(form.days)
    if (!form.name.trim() || form.agents.length === 0 || !Number.isInteger(days) || days < 1 || days > 365) {
      action.fail(panelExtras.tokens.required)
      return
    }
    const ok = await action.run(async () => {
      const created = await createAgentToken({ name: form.name.trim(), agents: form.agents, expiresInDays: days })
      setSecret(created.token)
      setCopied(false)
    })
    if (ok) {
      setForm(EMPTY)
      tokens.reload()
    }
  }

  const revoke = async (id: string) => {
    if (await action.run(() => revokeAgentToken(id))) tokens.reload()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret ?? '')
      setCopied(true)
    } catch {
      // Sin permiso de portapapeles: el valor sigue visible para copiarlo a mano.
    }
  }

  const dismiss = () => setSecret(null)

  return { tokens, form, change, toggleAgent, create, revoke, secret, copy, copied, dismiss, state: action.state, busy: action.busy }
}
