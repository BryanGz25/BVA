import { computed, linkedSignal, signal } from '@angular/core'
import { crm } from '../content/es'
import { crmSend } from '../services/crmService'
import { HttpError } from '../services/httpClient'
import { initialValues, missingField, toPayload, type CrmField, type CrmLine, type CrmRow } from '../utils/crm'

type Options = {
  method: () => 'POST' | 'PATCH'
  path: () => string
  fields: () => CrmField[]
  /** Registro que se edita: se precargan sus valores y solo viaja lo que cambie. */
  row: () => CrmRow | undefined
  extra?: () => Record<string, unknown> | undefined
  /** Envía todos los campos aunque no cambien (la API valida el registro completo). */
  full?: () => boolean
  onDone: () => void
}

/** Valores, validación y envío de un formulario del panel. */
export function useCrmForm({ method, path, fields, row, extra, full, onDone }: Options) {
  const initial = computed(() => initialValues(fields(), row()))
  const values = linkedSignal(() => initial())
  const sending = signal(false)
  const error = signal('')

  const change = (name: string, value: string | CrmLine[]) => values.update((v) => ({ ...v, [name]: value }))

  const submit = async () => {
    const missing = missingField(fields(), values())
    if (missing) {
      error.set(crm.required(missing))
      return
    }
    sending.set(true)
    error.set('')
    try {
      await crmSend(method(), path(), { ...toPayload(fields(), values(), row() && !full?.() ? initial() : undefined), ...extra?.() })
      onDone()
    } catch (failure) {
      error.set((failure instanceof HttpError && failure.detail) || crm.failed)
      sending.set(false)
    }
  }

  return { values, change, submit, sending: sending.asReadonly(), error: error.asReadonly() }
}
