import { computed, effect, signal } from '@angular/core'
import { fetchAgents, type PanelAgent } from '../services/tenantPanelService'
import { AGENT_SECTION_CODES } from '../utils/tenantPanel'

/** Cambia cuando la empresa compra o pierde un agente: el menú vuelve a pedir la lista. */
const version = signal(0)
export const refreshLicensedAgents = () => version.update((n) => n + 1)

/**
 * Agentes de la empresa para el menú del panel: los que tienen licencia vigente y quien entra puede
 * ver (la API ya filtra por rol y área). `enabled` es un getter: la sesión llega después.
 */
export function useLicensedAgents(enabled: () => boolean) {
  const agents = signal<PanelAgent[]>([])
  const configured = signal(false)

  effect((onCleanup) => {
    version()
    if (!enabled()) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchAgents(controller.signal)
      .then((catalog) => {
        agents.set(catalog.agents.filter((agent) => agent.licensed))
        configured.set(catalog.configured)
      })
      // Sin la lista, el panel sigue funcionando: solo no muestra las secciones de agentes.
      .catch(() => undefined)
  })

  const codes = computed(() => agents().map((agent) => agent.code).filter((code) => (AGENT_SECTION_CODES as readonly string[]).includes(code)))
  return { agents: agents.asReadonly(), codes, configured: configured.asReadonly(), reload: refreshLicensedAgents }
}
