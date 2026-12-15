import { effect, signal } from '@angular/core'
import { crmGet, type CrmPage } from '../services/crmService'
import { AGENT_PREVIEWS, type AgentPreview } from '../config/agentSections'
import type { CrmRow } from '../utils/crm'
import type { AgentSectionCode } from '../utils/tenantPanel'

export type PreviewState = { preview: AgentPreview; rows: CrmRow[]; status: 'loading' | 'ok' | 'error' }

/** Cuántas filas muestra cada lista corta: es un vistazo, el detalle está en el módulo. Las vistas (agenda, deudas, existencias) usan todas. */
const ROWS = 6

/**
 * Los datos de la empresa que usa el agente, en listas cortas. Solo se piden las de los módulos que
 * la empresa tiene. `code` y `modules` son getters (entradas del componente).
 */
export function useAgentPreviews(code: () => AgentSectionCode | null, modules: () => readonly string[]) {
  const lists = signal<PreviewState[]>([])

  effect((onCleanup) => {
    const current = code()
    const active = modules()
    const previews = current ? AGENT_PREVIEWS[current].filter((p) => active.includes(p.module)) : []
    lists.set(previews.map((preview) => ({ preview, rows: [], status: 'loading' })))
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    previews.forEach((preview, index) => {
      crmGet<CrmPage>(`${preview.resource.path}?${preview.query}`, controller.signal)
        .then((page) => !controller.signal.aborted && update(index, { rows: preview.view ? (page.items ?? []) : (page.items ?? []).slice(0, ROWS), status: 'ok' }))
        .catch(() => !controller.signal.aborted && update(index, { rows: [], status: 'error' }))
    })
  })

  const update = (index: number, change: Partial<PreviewState>) =>
    lists.update((all) => all.map((item, i) => (i === index ? { ...item, ...change } : item)))

  return { lists: lists.asReadonly() }
}
