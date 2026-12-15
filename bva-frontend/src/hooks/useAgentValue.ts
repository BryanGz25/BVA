import { signal } from '@angular/core'
import { useResource } from './useResource'
import { fetchAgentValue, fetchPlatformAgentValue } from '../services/agentValueService'

/** Valor de los agentes de la empresa en un mes (null = el mes en curso); recarga al cambiar el mes. */
export function useAgentValue() {
  const month = signal<string | null>(null)
  const resource = useResource((abort) => fetchAgentValue(month(), abort))
  return { ...resource, month, setMonth: (value: string) => month.set(/^\d{4}-\d{2}$/.test(value) ? value : null) }
}
export type AgentValueState = ReturnType<typeof useAgentValue>

/** /admin: valor por empresa y agente, con filtros para incluir BVA y las empresas de prueba. */
export function useAdminAgentValue() {
  const month = signal<string | null>(null)
  const platform = signal(false)
  const test = signal(false)
  const resource = useResource((abort) => fetchPlatformAgentValue({ month: month(), platform: platform(), test: test() }, abort))
  return { ...resource, month, platform, test, setMonth: (value: string) => month.set(/^\d{4}-\d{2}$/.test(value) ? value : null) }
}
export type AdminAgentValueState = ReturnType<typeof useAdminAgentValue>

