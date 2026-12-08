import { signal } from '@angular/core'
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
  const form = signal({ ...EMPTY, agents: [] as string[] })
  const secret = signal<string | null>(null)
  const copied = signal(false)

  const change = (key: 'name' | 'days', value: string) => form.update((f) => ({ ...f, [key]: value }))
  const toggleAgent = (code: string) =>
    form.update((f) => ({ ...f, agents: f.agents.includes(code) ? f.agents.filter((c) => c !== code) : [...f.agents, code] }))

  const create = async () => {
    const f = form()
    const days = Number(f.days)
    if (!f.name.trim() || f.agents.length === 0 || !Number.isInteger(days) || days < 1 || days > 365) {
      action.fail(panelExtras.tokens.required)
      return
    }
    const ok = await action.run(async () => {
      const created = await createAgentToken({ name: f.name.trim(), agents: f.agents, expiresInDays: days })
      secret.set(created.token)
      copied.set(false)
    })
    if (ok) {
      form.set({ ...EMPTY, agents: [] })
      tokens.reload()
    }
  }

  const revoke = async (id: string) => {
    if (await action.run(() => revokeAgentToken(id))) tokens.reload()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret() ?? '')
      copied.set(true)
    } catch {
      // Sin permiso de portapapeles: el valor sigue visible para copiarlo a mano.
    }
  }

  return {
    tokens,
    form: form.asReadonly(),
    change,
    toggleAgent,
    create,
    revoke,
    secret: secret.asReadonly(),
    copy,
    copied: copied.asReadonly(),
    dismiss: () => secret.set(null),
    state: action.state,
    busy: action.busy,
  }
}
