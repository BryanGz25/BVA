import { computed, effect, linkedSignal, signal } from '@angular/core'
import { useResource } from './useResource'
import { useSubmit } from './useSubmit'
import { fetchBroadcasts, previewAudience, sendBroadcast, type Audience, type AudiencePreview, type MailPurpose } from '../services/adminInsightsService'
import type { ApiTenantStatus } from '../services/adminTenantService'
import { adminLive } from '../content/es'
import { MAIL_TENANTS_PREFIX } from './useCompanyBulk'
import { IS_BROWSER } from '../utils/browser'

const { mail: text } = adminLive

const DEFAULT_AUDIENCE: Audience = { tenantStatuses: ['active', 'trial'], industries: [], plans: [], tenantIds: [], roles: ['owner'] }
/** Espera tras el último cambio de filtro antes de contar destinatarios. */
const PREVIEW_DELAY_MS = 350
const ALL_STATUSES: ApiTenantStatus[] = ['trial', 'active', 'suspended', 'cancelled']

/** Pone o quita un valor de una lista (selección múltiple). */
export const toggle = <T>(list: readonly T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

/** Empresas elegidas en la lista («empresas:3-8»): solo ids válidos, máximo 200. */
export function tenantsFromFilter(filter?: string): string[] {
  if (!filter?.startsWith(MAIL_TENANTS_PREFIX)) return []
  return [...new Set(filter.slice(MAIL_TENANTS_PREFIX.length).split('-').filter((id) => /^[1-9]\d{0,17}$/.test(id)))].slice(0, 200)
}

/**
 * Correos de BVA a sus clientes: plantilla, filtros de destinatarios (con su conteo en vivo),
 * confirmación antes de enviar e historial de envíos. Si llega con empresas elegidas en la lista,
 * el correo va solo a ellas (sea cual sea su estado) hasta que se quite la selección.
 */
export function useAdminMail(initial: () => string | undefined) {
  const first = text.presets[0]
  const presetId = signal<string>(first.id)
  const subject = signal<string>(first.subject)
  const body = signal<string>(first.body)
  const purpose = signal<MailPurpose>(first.purpose as MailPurpose)
  // Las entradas del componente aún no existen al crearlo: el filtro se lee al usar la señal.
  const audience = linkedSignal<Audience>(() => {
    const chosen = tenantsFromFilter(initial())
    return chosen.length
      ? { ...DEFAULT_AUDIENCE, tenantIds: chosen, tenantStatuses: ALL_STATUSES }
      : { ...DEFAULT_AUDIENCE, tenantStatuses: [...first.statuses] as ApiTenantStatus[] }
  })
  const preview = signal<AudiencePreview | null>(null)
  const counting = signal(false)
  const confirming = signal(false)
  const history = useResource(fetchBroadcasts)
  const submit = useSubmit()

  effect((onCleanup) => {
    const who = audience()
    const why = purpose()
    if (!IS_BROWSER) return
    let active = true
    counting.set(true)
    const timer = setTimeout(() => {
      previewAudience(who, why)
        .then((result) => active && preview.set(result))
        .catch(() => active && preview.set(null))
        .finally(() => active && counting.set(false))
    }, PREVIEW_DELAY_MS)
    onCleanup(() => {
      active = false
      clearTimeout(timer)
    })
  })

  const choosePreset = (id: string) => {
    presetId.set(id)
    confirming.set(false)
    const preset = text.presets.find((p) => p.id === id)
    if (!preset) {
      subject.set('')
      body.set('')
      return
    }
    subject.set(preset.subject)
    body.set(preset.body)
    purpose.set(preset.purpose as MailPurpose)
    audience.update((current) => (current.tenantIds.length ? current : { ...current, tenantStatuses: [...preset.statuses] as ApiTenantStatus[] }))
  }

  const clearTenants = () => {
    confirming.set(false)
    audience.update((current) => ({ ...current, tenantIds: [], tenantStatuses: [...DEFAULT_AUDIENCE.tenantStatuses] }))
  }

  const changeAudience = <K extends keyof Audience>(key: K, value: Audience[K][number]) => {
    confirming.set(false)
    audience.update((current) => ({ ...current, [key]: toggle(current[key] as Audience[K][number][], value) }))
  }

  const ready = computed(() => subject().trim().length >= 3 && body().trim().length >= 10)
  const canSend = computed(() => {
    const p = preview()
    return ready() && !counting() && Boolean(p && p.recipients > 0 && p.recipients <= p.max)
  })

  /** Primer clic: pide confirmar. Segundo: envía. */
  const send = async () => {
    if (!ready()) return submit.fail(text.required)
    if (!confirming()) return confirming.set(true)
    confirming.set(false)
    const input = { audience: audience(), purpose: purpose(), subject: subject().trim(), body: body().trim() }
    if (await submit.run(() => sendBroadcast(input), text.sent)) history.reload()
  }

  return {
    presetId, choosePreset, subject, body, purpose,
    setPurpose: (value: MailPurpose) => {
      confirming.set(false)
      purpose.set(value)
    },
    audience: audience.asReadonly(), changeAudience, clearTenants,
    preview: preview.asReadonly(), counting: counting.asReadonly(), canSend, confirming: confirming.asReadonly(), cancel: () => confirming.set(false),
    send, state: submit.state, history,
  }
}

export type AdminMailApi = ReturnType<typeof useAdminMail>
