import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchTenantOptions } from '../services/adminBillingService'
import {
  addAdminNote,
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
export function useAdminRequests(initialStatus = '', tenantId?: string) {
  const [status, setStatus] = useState(initialStatus)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<Id | null>(null)
  const fetcher = useCallback((signal: AbortSignal) => fetchAdminRequests({ status, page, tenantId }, signal), [status, page, tenantId])
  const list = useResource(fetcher)
  const filter = useCallback((value: string) => {
    setStatus(value)
    setPage(1)
    setOpen(null)
  }, [])
  return { ...list, status, filter, page, setPage, open, setOpen, pages: Math.max(1, Math.ceil((list.data?.total ?? 0) / 20)) }
}

/** Una solicitud con sus notas internas de BVA: cambiar el estado y anotar. */
export function useAdminRequest(id: Id, onChanged: () => void) {
  const fetcher = useCallback((signal: AbortSignal) => fetchAdminRequest(id, signal), [id])
  const detail = useResource(fetcher)
  const action = useAction(adminLive.saveError)
  const [note, setNote] = useState('')

  const setStatus = async (status: RequestStatus) => {
    if (await action.run(() => setAdminRequestStatus(id, status), adminLive.saved)) {
      detail.reload()
      onChanged()
    }
  }
  const addNote = async () => {
    if (!note.trim()) return
    if (await action.run(() => addAdminNote(id, note.trim()), adminLive.saved)) {
      setNote('')
      detail.reload()
    }
  }
  return { detail, note, setNote, setStatus, addNote, state: action.state, busy: action.busy }
}

const EMPTY = { kind: 'promotion', title: '', discount: '', starts: '', ends: '', tenantId: '' }

/** Promociones: lista, alta como borrador, publicar y pausar. */
export function useAdminCampaigns() {
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchCampaigns(page, signal), [page])
  const list = useResource(fetcher)
  const tenants = useResource(fetchTenantOptions)
  const action = useAction(adminLive.saveError)
  const [form, setForm] = useState(EMPTY)
  const change = useCallback((key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value })), [])

  const create = async () => {
    if (!form.title.trim() || !form.starts || !form.ends) {
      action.fail(adminLive.campaigns.required)
      return
    }
    const ok = await action.run(
      () =>
        createCampaign({
          kind: form.kind as AdminCampaign['kind'],
          title: form.title.trim(),
          ...(form.discount ? { discountPercent: Number(form.discount) } : {}),
          startsAt: `${form.starts}T00:00:00-06:00`,
          endsAt: `${form.ends}T23:59:59-06:00`,
          ...(form.tenantId ? { tenantId: form.tenantId } : {}),
        }),
      adminLive.campaigns.created,
    )
    if (ok) {
      setForm(EMPTY)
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

  return { ...list, tenants: tenants.data?.items ?? [], page, setPage, pages: Math.max(1, Math.ceil((list.data?.total ?? 0) / 20)), form, change, create, toggle, state: action.state, busy: action.busy }
}
