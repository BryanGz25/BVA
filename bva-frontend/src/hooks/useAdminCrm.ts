import { computed, linkedSignal, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchTenantOptions } from '../services/adminBillingService'
import {
  addAdminNote,
  replyAdminRequest,
  createCampaign,
  fetchAdminRequest,
  fetchAdminRequests,
  fetchCampaigns,
  pauseCampaign,
  publishCampaign,
  setAdminRequestStatus,
  type AdminCampaign,
} from '../services/adminCrmService'
import type { RequestStatus } from '../services/panelExtrasService'
import type { Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

/** Bandeja de solicitudes de BVA: filtro por estado, páginas y la solicitud abierta. */
export function useAdminRequests(initialStatus: () => string | undefined, tenantId: () => string | undefined) {
  const status = linkedSignal(() => initialStatus() ?? '')
  const page = signal(1)
  const open = signal<Id | null>(null)
  const list = useResource((abort) => fetchAdminRequests({ status: status(), page: page(), tenantId: tenantId() }, abort))
  const filter = (value: string) => {
    status.set(value)
    page.set(1)
    open.set(null)
  }
  return {
    ...list, status, filter, page, setPage: (p: number) => page.set(p), open, setOpen: (id: Id | null) => open.set(id),
    pages: computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 20))),
  }
}

/** Una solicitud con sus notas internas de BVA y la conversación con el cliente: estado, notas y respuestas. */
export function useAdminRequest(id: () => Id, onChanged: () => void) {
  const detail = useResource((abort) => fetchAdminRequest(id(), abort))
  const action = useAction(adminLive.saveError)
  const note = signal('')
  const reply = signal('')

  const setStatus = async (status: RequestStatus) => {
    if (await action.run(() => setAdminRequestStatus(id(), status), adminLive.saved)) {
      detail.reload()
      onChanged()
    }
  }
  const addNote = async () => {
    if (!note().trim()) return
    if (await action.run(() => addAdminNote(id(), note().trim()), adminLive.saved)) {
      note.set('')
      detail.reload()
    }
  }
  const sendReply = async () => {
    if (!reply().trim()) return
    if (await action.run(() => replyAdminRequest(id(), reply().trim()), adminLive.saved)) {
      reply.set('')
      detail.reload()
      onChanged()
    }
  }
  return {
    detail, note, setNote: (v: string) => note.set(v), setStatus, addNote,
    reply, setReply: (v: string) => reply.set(v), sendReply, state: action.state, busy: action.busy,
  }
}

const EMPTY = { kind: 'promotion', title: '', discount: '', starts: '', ends: '', tenantId: '' }

/** Promociones: lista, alta como borrador, publicar y pausar. */
export function useAdminCampaigns() {
  const page = signal(1)
  const list = useResource((abort) => fetchCampaigns(page(), abort))
  const tenants = useResource(fetchTenantOptions)
  const action = useAction(adminLive.saveError)
  const form = signal(EMPTY)
  const change = (key: keyof typeof EMPTY, value: string) => form.update((f) => ({ ...f, [key]: value }))

  const create = async () => {
    const f = form()
    if (!f.title.trim() || !f.starts || !f.ends) {
      action.fail(adminLive.campaigns.required)
      return
    }
    const ok = await action.run(
      () =>
        createCampaign({
          kind: f.kind as AdminCampaign['kind'],
          title: f.title.trim(),
          ...(f.discount ? { discountPercent: Number(f.discount) } : {}),
          startsAt: `${f.starts}T00:00:00-06:00`,
          endsAt: `${f.ends}T23:59:59-06:00`,
          ...(f.tenantId ? { tenantId: f.tenantId } : {}),
        }),
      adminLive.campaigns.created,
    )
    if (ok) {
      form.set(EMPTY)
      list.reload()
    }
  }

  const toggle = async (campaign: AdminCampaign) => {
    const pausing = campaign.status === 'active'
    const ok = await action.run(
      () => (pausing ? pauseCampaign(campaign.id) : publishCampaign(campaign.id)),
      pausing ? adminLive.campaigns.paused : adminLive.campaigns.published,
    )
    if (ok) list.reload()
  }

  return {
    ...list, tenants: computed(() => tenants.data()?.items ?? []), page, setPage: (p: number) => page.set(p),
    pages: computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 20))), form, change, create, toggle, state: action.state, busy: action.busy,
  }
}
