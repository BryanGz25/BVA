import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { agents as text } from '../content/es'
import { AGENT_PACKS } from '../config/agents'
import { agentsFor, type SectorFilter } from '../utils/agents'
import type { ContactPrefill } from './useBlankPreview'

/**
 * Catálogo de agentes: filtro por sector, agentes y paquetes visibles, y «Quiero…», que lleva al
 * formulario con el agente o paquete ya escrito en el mensaje.
 */
export function useAgentsCatalog() {
  const [sector, setSector] = useState<SectorFilter>('todos')
  const navigate = useNavigate()
  const list = useMemo(() => agentsFor(sector), [sector])
  const packs = useMemo(
    () => AGENT_PACKS.filter((p) => sector === 'todos' || p.sector === sector || p.id === 'todo'),
    [sector],
  )

  const want = useCallback(
    (what: string) => {
      const prefill: ContactPrefill = { prefill: { message: text.contactMessage(what), business: '', offering: 'agents' } }
      navigate(PATHS.contact, { state: prefill })
    },
    [navigate],
  )

  return { sector, setSector, list, packs, want }
}
