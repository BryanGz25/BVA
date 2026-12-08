import { computed, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { agents as text } from '../content/es'
import { AGENT_PACKS } from '../config/agents'
import { agentsFor, type SectorFilter } from '../utils/agents'
import type { ContactPrefill } from './useBlankPreview'
import { useNavigate } from './useRouter'

/**
 * Catálogo de agentes: filtro por sector, agentes y paquetes visibles, y «Quiero…», que lleva al
 * formulario con el agente o paquete ya escrito en el mensaje.
 */
export function useAgentsCatalog() {
  const sector = signal<SectorFilter>('todos')
  const navigate = useNavigate()
  const list = computed(() => agentsFor(sector()))
  const packs = computed(() => AGENT_PACKS.filter((p) => sector() === 'todos' || p.sector === sector() || p.id === 'todo'))

  const want = (what: string) => {
    const prefill: ContactPrefill = { prefill: { message: text.contactMessage(what), business: '', offering: 'agents' } }
    void navigate(PATHS.contact, { state: prefill })
  }

  return { sector: sector.asReadonly(), setSector: (value: SectorFilter) => sector.set(value), list, packs, want }
}
