import { useCallback, useEffect, useState } from 'react'
import { useResource } from './useResource'
import { useSubmit } from './useSubmit'
import {
  fetchBroadcasts,
  previewAudience,
  sendBroadcast,
  type Audience,
  type AudiencePreview,
  type MailPurpose,
} from '../services/adminInsightsService'
import type { ApiTenantStatus } from '../services/adminTenantService'
import { adminLive } from '../content/es'
import { MAIL_TENANTS_PREFIX } from './useCompanyBulk'

const { mail: text } = adminLive
type Preset = (typeof text.presets)[number]

const DEFAULT_AUDIENCE: Audience = { tenantStatuses: ['active', 'trial'], industries: [], plans: [], tenantIds: [], roles: ['owner'] }
/** Espera tras el último cambio de filtro antes de contar destinatarios. */
const PREVIEW_DELAY_MS = 350

/** Pone o quita un valor de una lista (selección múltiple). */
export const toggle = <T,>(list: readonly T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

const ALL_STATUSES: ApiTenantStatus[] = ['trial', 'active', 'suspended', 'cancelled']

/** Empresas elegidas en la lista (?filtro=empresas:3-8): solo ids válidos, máximo 200. */
export function tenantsFromFilter(filter?: string): string[] {
  if (!filter?.startsWith(MAIL_TENANTS_PREFIX)) return []
  return [...new Set(filter.slice(MAIL_TENANTS_PREFIX.length).split('-').filter((id) => /^[1-9]\d{0,17}$/.test(id)))].slice(0, 200)
}

/**
 * Correos de BVA a sus clientes: plantilla, filtros de destinatarios (con su conteo en vivo),
 * confirmación antes de enviar e historial de envíos. Si llega con empresas elegidas en la lista,
 * el correo va solo a ellas (sea cual sea su estado) hasta que se quite la selección.
 */
export function useAdminMail(initial?: string) {
  const chosen = tenantsFromFilter(initial)
  const [presetId, setPresetId] = useState<string>(text.presets[0].id)
  const [subject, setSubject] = useState<string>(text.presets[0].subject)
  const [body, setBody] = useState<string>(text.presets[0].body)
  const [purpose, setPurpose] = useState<MailPurpose>(text.presets[0].purpose as MailPurpose)
  const [audience, setAudience] = useState<Audience>(() =>
    chosen.length ? { ...DEFAULT_AUDIENCE, tenantIds: chosen, tenantStatuses: ALL_STATUSES } : { ...DEFAULT_AUDIENCE, tenantStatuses: [...text.presets[0].statuses] as ApiTenantStatus[] },
  )
  const [preview, setPreview] = useState<AudiencePreview | null>(null)
  const [counting, setCounting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const history = useResource(fetchBroadcasts)
  const submit = useSubmit()

  useEffect(() => {
    let active = true
    setCounting(true)
    const timer = window.setTimeout(() => {
      previewAudience(audience, purpose)
        .then((result) => active && setPreview(result))
        .catch(() => active && setPreview(null))
        .finally(() => active && setCounting(false))
    }, PREVIEW_DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [audience, purpose])

  const choosePreset = useCallback((id: string) => {
    setPresetId(id)
    setConfirming(false)
    const preset: Preset | undefined = text.presets.find((p) => p.id === id)
    if (!preset) {
      setSubject('')
      setBody('')
      return
    }
    setSubject(preset.subject)
    setBody(preset.body)
    setPurpose(preset.purpose as MailPurpose)
    setAudience((current) => (current.tenantIds.length ? current : { ...current, tenantStatuses: [...preset.statuses] as ApiTenantStatus[] }))
  }, [])

  const clearTenants = useCallback(() => {
    setConfirming(false)
    setAudience((current) => ({ ...current, tenantIds: [], tenantStatuses: [...DEFAULT_AUDIENCE.tenantStatuses] }))
  }, [])

  const changeAudience = useCallback(<K extends keyof Audience>(key: K, value: Audience[K][number]) => {
    setConfirming(false)
    setAudience((current) => ({ ...current, [key]: toggle(current[key] as Audience[K][number][], value) }))
  }, [])

  const ready = subject.trim().length >= 3 && body.trim().length >= 10
  const canSend = ready && !counting && Boolean(preview && preview.recipients > 0 && preview.recipients <= preview.max)

  /** Primer clic: pide confirmar. Segundo: envía. */
  const send = useCallback(async () => {
    if (!ready) return submit.fail(text.required)
    if (!confirming) return setConfirming(true)
    setConfirming(false)
    const ok = await submit.run(() => sendBroadcast({ audience, purpose, subject: subject.trim(), body: body.trim() }), text.sent)
    if (ok) history.reload()
  }, [ready, confirming, submit, audience, purpose, subject, body, history])

  return {
    presetId, choosePreset,
    subject, setSubject, body, setBody,
    purpose, setPurpose: (value: MailPurpose) => { setConfirming(false); setPurpose(value) },
    audience, changeAudience, clearTenants,
    preview, counting, canSend, confirming, cancel: () => setConfirming(false),
    send, state: submit.state, history,
  }
}

export type AdminMailApi = ReturnType<typeof useAdminMail>
